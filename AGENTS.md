# Casino Trainer: notes for agents

A blackjack and roulette trainer for iPhone that teaches the real odds and shows how casinos play on people. Svelte 5 and TypeScript: a shell and seven parts, each built on its own by Vite and joined on one static page. GitHub builds it and puts it on GitHub Pages: a push to `trunk` is live for every player once its tests pass.

## Ground rules

- Ask Dan before anything outward-facing: pushing to `trunk`, tags, releases, Cloudflare.
- Work on `trunk`. A big rework goes on a branch with a pull request when Dan asks for one.
- Commits are authored and committed by Dan Riddell. Commits, releases and files carry no AI mentions or co-author lines.
- The VAPID private key and every other secret live only in Cloudflare and GitHub.
- Make small, exact changes. Reformatting old code hides the real change.
- `npm ci` once, then `npm run dev` to work on it. The browser tests run on `npm run build:test`, so build again after every change.
- A release gets a semver tag and a GitHub release with short bullet notes: minor for anything a player can see or choose, patch for fixes and polish. It bumps `APPV` in `packages/state/core.ts`; `BUILD` beside it goes up with every push that changes the app, and back to 1 for a new version.

## What must stay true

- **Play money, honest odds.** Only practice chips are ever at stake, and the coach always tells the truth, even beside a casino trick. New tricks only when Dan asks.
- **Progress is sacred.** Players' saves live in `ct_*` keys on their phone. Keys keep their names, and closing the app never loses a bet.
- **Career mode is a secret.** Nothing shows, counts or hints at it before the player earns the invitation, or at later places before they are reached.
- **Both games match.** Blackjack and roulette share the same frame, button places and words.
- **Pages fit.** Fixed size, no page scroll, nothing shifts between states. Portrait doesn't change by a pixel unless Dan asked for it.
- **One gesture, one owner. One choice, one control.** Nothing opens on top of a card.
- **It moves like a real table.** Cards and chips go where a dealer would send them, and every movement obeys the Animations setting.

## Read before you change

| Changing | Read |
|---|---|
| Any code | [code.md](docs/conventions/code.md) |
| What one part uses of another, or the build | [parts.md](docs/conventions/parts.md) |
| A page or feature | its row in [app-areas.md](docs/conventions/app-areas.md), and its page in `docs/implemented/` |
| What is on screen, or where | [layout.md](docs/conventions/layout.md) |
| A swipe, drag, hold or shake | [gestures.md](docs/conventions/gestures.md) |
| A popup, tip, panel, toast or notification | [messages.md](docs/conventions/messages.md) |
| Any words a player reads | [wording.md](docs/conventions/wording.md) |
| A setting, or anything a setting affects | [settings.md](docs/conventions/settings.md) |
| Hints, bets advice, bonuses, prizes or nudges | [coaching-and-tricks.md](docs/conventions/coaching-and-tricks.md) |
| Anything saved | [saving.md](docs/conventions/saving.md) |
| `packages/rules/rules.js`, `apps/shell/friends/friends.ts` or `workers/tables` | [shared-code.md](docs/conventions/shared-code.md) |
| A test, or getting ready to push | [testing.md](docs/conventions/testing.md) |

For a new feature, first check `docs/ideas/` and `docs/declined/`: it may have been planned or turned down. The reasons behind the rules are in `docs/decisions/`.

## Done means

- Every test for what you touched passes, and new behaviour has a test.
- It works in both games, both orientations and every setting it meets.
- The page above that describes it is still true, and a shipped feature has its file in `docs/implemented/` with the version.
