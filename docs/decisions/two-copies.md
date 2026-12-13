# Two copies of the app

The app lives on GitHub Pages and as a claude.ai artifact. The artifact can't install or receive pushes, so it leaves out notifications, the service worker and the Worker, and keeps its `claude:search` tag. It is patched by matching content because it has drifted from the repo. The table of what goes where is in `AGENTS.md`.
