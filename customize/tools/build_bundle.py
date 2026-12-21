"""Pack a template repository and the customizer engine for the in-browser customizer.

Usage (from the project-guide folder):

    python customize/tools/build_bundle.py ../ai-project-management-saas main ../privacy-first-project-customizer taskflow

Writes customize/bundle/<template>.json (every Git-tracked file of the template at that ref, minus
files the customizer's secret filter excludes) and customize/bundle/engine.json (the customizer's
Python sources at its current commit). Both record the exact commit they came from.
"""

from __future__ import annotations

import base64
import json
import subprocess
import sys
from pathlib import Path

template_repo, ref, engine_repo = Path(sys.argv[1]).resolve(), sys.argv[2], Path(sys.argv[3]).resolve()
template_id = sys.argv[4] if len(sys.argv) > 4 else "taskflow"
sys.path.insert(0, str(engine_repo))
from customizer.copier import is_sensitive  # noqa: E402

out_dir = Path(__file__).resolve().parents[1] / "bundle"
out_dir.mkdir(exist_ok=True)


def git(repo: Path, *args: str) -> bytes:
    return subprocess.run(["git", "-C", str(repo), *args], check=True, capture_output=True).stdout


commit = git(template_repo, "rev-parse", ref).decode().strip()
files, excluded = {}, []
for line in git(template_repo, "ls-tree", "-r", "-z", ref).split(b"\0"):
    if not line:
        continue
    meta, path = line.decode("utf-8").split("\t", 1)
    mode, kind, sha = meta.split()
    if kind != "blob":
        continue
    if is_sensitive(path):
        excluded.append(path)
        continue
    data = git(template_repo, "cat-file", "blob", sha)
    entry: dict[str, object] = {"x": mode == "100755"}
    try:
        entry["t"] = data.decode("utf-8")
    except UnicodeDecodeError:
        entry["b"] = base64.b64encode(data).decode("ascii")
    files[path] = entry
bundle = {"template": template_id, "repository": "olapuwarmanikanth-dev/" + template_repo.name,
          "commit": commit, "excluded": sorted(excluded), "files": files}
(out_dir / f"{template_id}.json").write_text(json.dumps(bundle, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

engine_commit = git(engine_repo, "rev-parse", "HEAD").decode().strip()
sources = {}
for p in sorted((engine_repo / "customizer").rglob("*.py")):
    rel = p.relative_to(engine_repo).as_posix()
    sources[rel] = git(engine_repo, "show", f"HEAD:{rel}").decode("utf-8")
engine = {"repository": "olapuwarmanikanth-dev/privacy-first-project-customizer", "commit": engine_commit,
          "files": sources}
(out_dir / "engine.json").write_text(json.dumps(engine, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"template {commit[:7]}: {len(files)} files, {len(excluded)} excluded; engine {engine_commit[:7]}: {len(sources)} files")
