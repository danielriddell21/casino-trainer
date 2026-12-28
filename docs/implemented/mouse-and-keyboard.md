# Mouse and keyboard

Shipped: tour words v2.4.4, shelf arrows, keys on buttons and buttons that light up v2.4.5.

On a computer everything a finger does has a click or a key. What only a mouse should see sits under `@media (hover:hover) and (pointer:fine)`, so phones never change (`apps/shell/styles/mouse.css`).

| Where | Key |
|---|---|
| Blackjack, Play and Practice | H, S, D and P for Hit, Stand, Double and Split |
| Roulette Practice | 1 to 4 for the answers, or the digits, Backspace and Enter on the number pad |
| Deal, Spin, Next hand, Next question | Enter or Space |
| Popups, the shop and the two cards | Escape closes them |

- A button with a key shows it at its left edge, on top of the button, so nothing moves. A button you can't press shows none, and a screen reader doesn't read it. The keys themselves are in `apps/shell/nav.ts`.
- Buttons light up under the mouse.
- A shop shelf shows an arrow at each end that has more past it (`apps/shop/Shelf.svelte`).
- A drag ends when the mouse lets go, wherever that is, and the tour speaks of clicks (v2.4.4). Its bubble stands on the side with room for it (v2.4.7).

`tests/mouse.mjs` checks all of it at 1440x900, and the bubble at two more sizes.
