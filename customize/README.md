# Customize TaskFlow in your browser

**Open it:** https://olapuwarmanikanth-dev.github.io/project-guide/customize/

For people who do not write code. Describe what you need in the chat box ("Name it CaseDesk for Northwind Legal, green colour, roles Partner, Manager, Associate, Client…"), check the plan, and download your own customized copy of [TaskFlow](https://github.com/olapuwarmanikanth-dev/ai-project-management-saas) as a ZIP.

## How it works

1. **Chat** (`chat.js`): keyword rules turn plain sentences into requirements (name, company, colour, 4 role names, 4 stage names, up to 10 extra task fields). The chat asks for anything missing; the panel beside it shows the result and can be edited directly.
2. **Optional local AI**: with Ollama running on the same computer, the chat sends each message to `http://localhost:11434` and nowhere else. A small model can guess, so a value is kept only if the user's own message contains it; the built-in rules fill in anything the model missed.
3. **Engine** (`runner.py` + `bundle/engine.json`): the unchanged Python code of the [Privacy-First Project Customizer](https://github.com/olapuwarmanikanth-dev/privacy-first-project-customizer) runs in the browser with [Pyodide](https://pyodide.org) (served from `pyodide/`, MPL-2.0; see [pyodide/LICENSES.md](pyodide/LICENSES.md)). It validates the requirements, checks every exact edit against the template (`bundle/taskflow.json`, the public TaskFlow repository at a recorded commit), applies them, writes `CUSTOMIZATION_REPORT.md` and builds the ZIP.

Nothing is uploaded: the page loads its own files from this site, and the requirements and the copy stay in the browser.

## Verified

- The browser build gives byte-identical files to `python -m customizer apply` with the same requirements (114 files, 0 differences apart from the report).
- A copy made through the chat passed all 7 checks of `customizer verify`: ruff format, ruff lint, mypy, 69 backend tests (including 9 generated), frontend type check, lint and tests.
- The page makes no requests to other sites (checked in a browser test).

## Limits

- Only TaskFlow can be customized for now.
- A browser cannot run the project's tests; the report says so and explains how to run them.
- The page and the chat speak English, Telugu, Hindi, Tamil and Kannada (🌐 menu, or `?lang=te|hi|ta|kn`). In any language you can answer the questions one by one; role, stage and field names can be written in your own script. The app and company names must use English letters (the template requires it). Writing everything in one long sentence works in English; in other languages it needs the optional local AI.
- A local AI helps with longer or unusual sentences, but its answers are filtered and you should still check the panel before building.
- To run the downloaded app you need Docker Desktop (see "Run it" in its README).

## Rebuild the bundles

```sh
python customize/tools/build_bundle.py ../ai-project-management-saas main ../privacy-first-project-customizer
node customize/tools/test_chat.mjs
```
