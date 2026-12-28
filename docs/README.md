# Docs

One file per feature or decision. Keep each short: what it is, why, and where it stands.

| Folder | Holds |
|---|---|
| `ideas/` | Proposals not built yet. |
| `implemented/` | Shipped features, with the version they arrived in. |
| `declined/` | Things tried or proposed and then dropped, and why. |
| `decisions/` | Standing rules and the reasons behind them. The rules themselves live in `conventions/`. |
| `conventions/` | How the app and its code work today, and the rules to keep. `AGENTS.md` says when to read each page. |

How the app fits together: [app-areas.md](conventions/app-areas.md) for its pages, [parts.md](conventions/parts.md) for its code.

Every option that was drawn, with the one chosen, is in the [design document](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-start). A "Designs" line on a page here opens its part of it. It is Dan's own, so the links open only for people he shares it with.

When an idea ships, move its file to `implemented/` and add the version. When one is dropped, move it to `declined/` with the reason.
