# Project Guide

One animated video about the 9 portfolio projects of Manikanth Olapuwar: how each one works, its features, how to try the live demo, and how to get your own copy (and customize it).

**Open it:** https://olapuwarmanikanth-dev.github.io/project-guide/

- **One video, 5 languages:** English, తెలుగు (Telugu), हिन्दी (Hindi), தமிழ் (Tamil), ಕನ್ನಡ (Kannada). Choose the language from the 🌐 menu in the player, at any time, even while it plays; the captions and labels change instantly.
- Plays like a video: one timeline of 10 chapters (a 5-scene introduction, then 7 animated scenes per project), with play/pause, a chapter menu, a seekable progress bar with chapter marks, and full screen.
- Optional narration uses the voices built into your browser (Web Speech API). Nothing is downloaded or sent anywhere; if a voice for a language is not installed, the captions are still shown.
- One static HTML file, no build, no tracking, no external requests.

- **One video per project, too:** `?p=<project>&lang=<en|te|hi|ta|kn>` plays only that project (7 scenes: what it is, how it works, features, try it, step by step, fit it to your requirements, get your own copy). Each project's GitHub README links to its own video, with an animated preview.

**No coding? Customize a project in your browser:** https://olapuwarmanikanth-dev.github.io/project-guide/customize/ (TaskFlow, LiDAR Annotation QA, Knowledge Assistant or Workflow Automation; 5 languages) — describe what you need in a chat box and download your own customized copy as a ZIP. It runs the [Privacy-First Project Customizer](https://github.com/olapuwarmanikanth-dev/privacy-first-project-customizer) inside the browser with Pyodide (served from this site): nothing is uploaded, no account is needed. An optional local AI (your own Ollama) can help the chat understand longer sentences. See [customize/README.md](customize/README.md).

Deep links: full video `?ch=<chapter>&lang=…`, one project `?p=<project>&lang=…`, for example `?p=lidar&lang=ta`. Projects: `lidar`, `customizer`, `rag`, `workflow`, `taskflow`, `opsdash`, `salesforce`, `codereview`, `finrisk`.

Created and maintained by Manikanth Olapuwar, built with AI-assisted development (Claude Code). MIT License.
