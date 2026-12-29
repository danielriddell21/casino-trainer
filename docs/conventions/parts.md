# Parts

Designs: [how the app is built](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-split).

![The shell joins the parts, and all of them use the same packages](../images/parts.webp)

The app is a shell and seven parts, each built on its own and joined on the page.

| Folder | What it is |
|---|---|
| `apps/shell` | The page: header, bottom bar, strategy card, player card and Settings, popups, the tour, friends and Christmas. It opens the parts and starts the app. |
| `apps/blackjack`, `roulette`, `practice`, `history`, `shop` | There from the start. |
| `apps/career` | Fetched only once the player has earned it. |
| `apps/arcade` | After hours, the machines in Practice. Fetched only when the player goes in. |
| `packages/rules` | `rules.js`: what every hand and bet pays. Plain JavaScript, as the table server reads it too. |
| `packages/state` | What the app keeps and saves, money, sounds, swipes and popups. |
| `packages/ui` | The pieces every part draws with, listed below. |

- **A part imports only from the packages,** as `@casino/state`, `@casino/ui` or `@casino/rules`, never from another part. A package knows only the ones before it: rules, state, ui.
- **What a part lets others use is its contract** (`contract.ts` in its folder). They reach it through `parts` in `packages/state/parts.ts`: `parts.shop.shOpen()`. Keep contracts short: `tests/conventions.mjs` fails on a line nobody uses.
- **Nothing outside is ready while a part loads.** Use `parts` inside functions, never at the top of a file. What has to happen at the start goes in the part's `init()`, which `apps/shell/main.ts` calls once every part is there.
- **One copy of everything shared.** `tools/build.ts` leaves names from outside a part's folder as they are, and the page's import map says which file each one is. That is how there is one Svelte and one pot.
- **A change builds only its own part.** What was built is kept in `.parts/` under a fingerprint of the folder. The other parts keep their files, so phones fetch only the one that changed.
- **Versions always match.** The page names the exact file of every part, and the service worker keeps a new page only once all of them have arrived. An old part never meets a new one.
- **Styles** belong to their part's folder, but the page still shares them. Their order is `STYLES` in `apps/shell/page.ts`: the later one wins.
- **Shared pieces first.** `packages/ui` has `Buttons` (the foot of a popup or sheet), `Pills` (a few choices), `Popup`, `Says` (the floor manager and his bubble), `Sheet`, `Stats`, `ChipPicker` and `TableButtons` (the same in both games), `Pockets` (a roulette wheel) and `Cards`. Use one, or give it a prop, before writing the markup again.
- **Career mode's page sees none of the app's styles.** The look of cards and buttons that both draw is in `packages/ui/basics.css`, which each of them loads. The colours have names in `apps/shell/styles/base.css` and reach career mode too.
- **A new part:** a folder with `index.ts`, `contract.ts` and `package.json`, its name in `apps/shell/page.ts` and `packages/state/parts.ts`, an import in `apps/shell/main.ts`, and `npm install`.
- **A new machine in After hours:** a folder in `apps/arcade` with a `machine.ts` (its shape is in `apps/arcade/machine.ts`), which the room finds by itself, and `ready: true` on its row of `MACHINES` in `apps/practice/after-hours.ts`. The room does the rest: the closed machine, how to play, pause, coins, best score and the end. The game asks with `run.ask()`, answers with `run.answer()` and moves with `run.loop()`, which stops when the run is paused. It must also work when `run.calm` is true (Animations off).
- **Only the app's own files run.** `tools/build.ts` puts a content policy in the page: a script written into it doesn't run, and it reaches only the servers in `SERVERS` (`apps/shell/page.ts`). A new server goes in that list, and a new kind of file (a font, a sound, a picture from elsewhere) needs its line in the policy. `npm run dev` has no policy, so check with a build.
