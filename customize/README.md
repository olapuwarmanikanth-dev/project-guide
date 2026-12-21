# Customize a project in your browser

**Open it:** https://olapuwarmanikanth-dev.github.io/project-guide/customize/

For people who do not write code. Describe what you need in the chat box ("Name it CaseDesk for Northwind Legal, green colour, roles Partner, Manager, Associate, Client…"), check the plan, and download your own customized copy as a ZIP. Choose the project at the top of the page (or link with `?project=`):

| Project | `?project=` | What the chat can change |
|---|---|---|
| [TaskFlow](https://github.com/olapuwarmanikanth-dev/ai-project-management-saas) | `taskflow` | name, organisation, colour, 4 role names, 4 stage names, up to 10 extra task fields |
| [LiDAR Annotation QA](https://github.com/olapuwarmanikanth-dev/lidar-annotation-qa-platform) | `lidar-qa` | name, colour |
| [Knowledge Assistant](https://github.com/olapuwarmanikanth-dev/enterprise-rag-knowledge-platform) | `rag-kb` | name, demo organisation, colour |
| [Workflow Automation](https://github.com/olapuwarmanikanth-dev/agentic-business-workflow-automation) | `workflow` | name, demo organisation, colour |
| [Operations analytics](https://github.com/olapuwarmanikanth-dev/operations-data-analytics-dashboard) | `ops-dash` | name, colour |
| [revagent (code review)](https://github.com/olapuwarmanikanth-dev/ai-code-review-testing-agent) | `code-review` | name, colour |
| [Research and risk lab](https://github.com/olapuwarmanikanth-dev/financial-research-risk-assistant) | `fin-risk` | name, colour |
| [Sales CRM (Salesforce)](https://github.com/olapuwarmanikanth-dev/salesforce-sales-crm-automation) | `sales-crm` | app name, app header colour |

## How it works

1. **Chat** (`chat.js`): keyword rules turn plain sentences into requirements (name, company, colour, 4 role names, 4 stage names, up to 10 extra task fields). The chat asks for anything missing; the panel beside it shows the result and can be edited directly.
2. **Optional local AI**: with Ollama running on the same computer, the chat sends each message to `http://localhost:11434` and nowhere else. A small model can guess, so a value is kept only if the user's own message contains it; the built-in rules fill in anything the model missed.
3. **Engine** (`runner.py` + `bundle/engine.json`): the unchanged Python code of the [Privacy-First Project Customizer](https://github.com/olapuwarmanikanth-dev/privacy-first-project-customizer) runs in the browser with [Pyodide](https://pyodide.org) (served from `pyodide/`, MPL-2.0; see [pyodide/LICENSES.md](pyodide/LICENSES.md)). It validates the requirements, checks every exact edit against the chosen template (`bundle/<project>.json`, that public repository at a recorded commit, loaded only when the project is chosen), applies them, writes `CUSTOMIZATION_REPORT.md` and builds the ZIP.

Nothing is uploaded: the page loads its own files from this site, and the requirements and the copy stay in the browser.

## Verified

- The browser build gives byte-identical files to `python -m customizer apply` with the same requirements (114 files, 0 differences apart from the report).
- A copy made through the chat passed all 7 checks of `customizer verify`: ruff format, ruff lint, mypy, 69 backend tests (including 9 generated), frontend type check, lint and tests.
- LiDAR Annotation QA, Knowledge Assistant and Workflow Automation: the chat-built ZIPs are identical to `customizer apply` with the same requirements (151, 157 and 157 files; the only differences are Windows line endings in the local checkout used for the comparison). Copies with a new name, organisation and colour passed each project's own checks: 162, 169 and 210 backend tests, plus frontend type check, lint and tests.
- Analytics, code review, finance and Salesforce: the chat-built ZIPs are identical to `customizer apply` (102, 109, 84 and 192 files). Copies with a new name and colour passed each project's own checks: 68, 127 and 75 backend tests plus frontend checks; for Salesforce the project's checks (ESLint, Prettier, Apex syntax, XML, LWC Jest) and a check-only deploy to a Developer Edition org that ran all 47 Apex tests (0 failed; nothing saved).
- The page makes no requests to other sites (checked in a browser test).

## Limits

- All 8 projects. Apart from TaskFlow, the chat changes the name and colour (and the demo organisation where there is one).
- Salesforce: the customizer's secret filter leaves out the two credential definition files in `config/integration` (they are listed under "Not copied" in the report); copy them from the original repository if you deploy that folder.
- A browser cannot run the project's tests; the report says so and explains how to run them.
- The page and the chat speak English, Telugu, Hindi, Tamil and Kannada (🌐 menu, or `?lang=te|hi|ta|kn`). In any language you can answer the questions one by one; role, stage and field names can be written in your own script. The app and company names must use English letters (the template requires it). Writing everything in one long sentence works in English; in other languages it needs the optional local AI.
- A local AI helps with longer or unusual sentences, but its answers are filtered and you should still check the panel before building.
- To run the downloaded app you need Docker Desktop (see "Run it" in its README).

## Rebuild the bundles

```sh
python customize/tools/build_bundle.py ../ai-project-management-saas main ../privacy-first-project-customizer taskflow
python customize/tools/build_bundle.py ../lidar-annotation-qa-platform main ../privacy-first-project-customizer lidar-qa
python customize/tools/build_bundle.py ../enterprise-rag-knowledge-platform main ../privacy-first-project-customizer rag-kb
python customize/tools/build_bundle.py ../agentic-business-workflow-automation main ../privacy-first-project-customizer workflow
# likewise ops-dash, code-review, fin-risk and sales-crm from their repositories' main branch
node customize/tools/test_chat.mjs
```
