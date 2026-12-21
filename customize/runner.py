"""Glue between the web page and the customizer engine, run in the browser by Pyodide.

The engine (privacy-first-project-customizer) is used unchanged: config.parse validates the
requirements, templates plan the exact edits, patcher checks and applies them, engine.write_report
writes the report. Nothing here opens a network connection; files live in the in-memory file system.
"""

from __future__ import annotations

import io
import json
import re
import shutil
import stat
import zipfile
from pathlib import Path

from customizer import config, engine, patcher
from customizer.copier import CopyResult

WORK = Path("/work")
META: dict = {}


def load_template(meta_json: str) -> None:
    """Select the template whose files the page wrote to /template/<id>."""
    META.clear()
    META.update(json.loads(meta_json))


def _template() -> Path:
    return Path("/template") / META["template"]


def _problems(exc: Exception) -> list[str]:
    return exc.problems if isinstance(exc, config.ConfigError) else [str(exc)]


def check(req_json: str) -> str:
    """Validate and dry-run. Returns {"ok", "problems"} or {"ok", "plan", "files"}."""
    try:
        req = config.parse(json.loads(req_json))
        groups = engine.plan(req, _template())
    except (config.ConfigError, patcher.PatchError) as exc:
        return json.dumps({"ok": False, "problems": _problems(exc)})
    files = sorted({ch.path for _, chs in groups for ch in chs})
    return json.dumps({"ok": True, "plan": engine.describe(groups), "files": files,
                       "groups": [title for title, _ in groups]})


def _slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "my-app"


def build(req_json: str, used_local_ai: bool) -> bytes:
    """Copy the template, apply every change group, write the report, return a ZIP."""
    req = config.parse(json.loads(req_json))
    groups = engine.plan(req, _template())
    if WORK.exists():
        shutil.rmtree(WORK)
    out = WORK / _slug(req.app_name or f"{META['template']}-custom")
    shutil.copytree(_template(), out)
    applied = [(title, patcher.apply(out, changes)) for title, changes in groups]
    copied = sorted(p.relative_to(out).as_posix() for p in out.rglob("*") if p.is_file())
    engine.write_report(req, out, CopyResult(copied, META.get("excluded", []), META.get("commit")), applied)

    how = ("in your web browser. The requirements were read by a local AI model (Ollama) on your own "
           "computer" if used_local_ai else "in your web browser. The requirements were read by built-in rules")
    report = out / "CUSTOMIZATION_REPORT.md"
    text = report.read_text(encoding="utf-8")
    text = text.replace("on this machine.\nNo network access, no AI model and no remote service were used.",
                        f"{how}.\nThe requirements and the copy never left the browser; no remote service was used.")
    text = text.replace("Only files tracked by Git were copied.",
                        f"The template is {META.get('repository')} at the commit above. Only files tracked by Git were copied.")
    text = text.replace("Not run yet. Run `python -m customizer verify <this folder>`.",
                        "Not run yet (a browser cannot run the project's tests). On your computer, run "
                        "`python -m customizer verify <this folder>` from the Privacy-First Project Customizer, "
                        "or follow README.md (Docker) to start the app.")
    text = text.replace("## Changes (one Git commit each)", "## Changes (grouped; run `git init` to start your own history)")
    report.write_text(text, encoding="utf-8")
    data = json.loads((out / "customization.json").read_text(encoding="utf-8"))
    data["built_in"] = "web browser (Pyodide)"
    data["requirements_read_by"] = "local AI model (Ollama)" if used_local_ai else "built-in rules"
    data["network"] = "no remote service was used; the requirements and the copy never left the browser"
    (out / "customization.json").write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")

    executable = set(META.get("executable", []))
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for path in sorted(out.rglob("*")):
            if not path.is_file():
                continue
            rel = path.relative_to(out).as_posix()
            info = zipfile.ZipInfo(f"{out.name}/{rel}", date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            mode = 0o755 if rel in executable else 0o644
            info.external_attr = (stat.S_IFREG | mode) << 16
            zf.writestr(info, path.read_bytes())
    return buf.getvalue()
