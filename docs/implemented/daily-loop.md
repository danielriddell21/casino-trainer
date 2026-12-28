# Daily loop

Shipped: v0.6.0, refined in v0.7.0 and v1.2.1.

Designs: [the daily loop](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-messages).

![A day, step by step](../images/daily-loop.webp)

- One warm-up a day: 10 hands and 3 payouts, £10 and 2× coins for 15 minutes. With no streak it just offers the reward; with one it shows today's streak (v1.2.1). Popups and events wait until the warm-up is done.
- The streak counts days played, not wins. Evening risk banner, streak-lost popup, and milestone rewards (scratch card, gold chip, bonus wheel, floor manager envelope).
- Daily goal counter starts at 0; the daily wheel unlocks at 5 right answers. Prizes and odds are in `DWP` (25p most often, £50 rarest). The popup has Skip and Spin (no odds screen); the spin counts as used only once it is collected or skipped. A staged near miss and a paid £5 re-spin are casino tricks, listed in `docs/conventions/coaching-and-tricks.md`. A lost streak shows a guilt popup with a paid repair (£50, doubling each use).
- Warm-up: it counts for the day it was started on. Milestone popups, the risk banner and random events wait until it is done. "Later" keeps it open: the evening risk banner starts it. Coming back to the app on a new day runs the daily loop again without a reload.
- Scratch cards keep the prize hidden: the button says "Scratch, or tap to reveal" until enough is scratched or it is tapped (v1.7.7).
- Random events in Play and Practice start once the warm-up is done (`random-events.md`).
