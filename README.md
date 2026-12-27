# Casino Trainer

A blackjack and roulette trainer for your phone. Play hands with a coach that explains every move, drill basic strategy until it sticks, and practise roulette payouts like a croupier.

**Live:** https://danielriddell21.github.io/casino-trainer/

## Using it

Open the link in Safari on your iPhone, tap **Share → Add to Home Screen**, and it runs full screen like an app. It works offline after the first load.

- **Blackjack:** UK rules (8 decks, no hole card, dealer stands on soft 17). Play with practice chips, or drill every hand against an exact strategy chart.
- **Roulette:** European wheel with the half-back-on-zero rule. Spin, place bets, and practise working out payouts.
- **Daily:** a short warm-up, a streak, and coins to spend on table cosmetics.
- **Reminders:** optional notifications for the daily warm-up and a streak warning. See [workers/push/README.md](workers/push/README.md) to set up the service that sends them.

Progress is saved in your browser and never leaves your device. To move it between copies of the app, use **Profile (tap the wallet) → ⚙ → You → Move my progress**.

## Development

Svelte 5 and TypeScript, built with Vite. It needs Node 22.18 or newer. The app is a shell and six parts in `apps/`, on what they share in `packages/`: see [parts.md](docs/conventions/parts.md).

```
npm ci
npm run dev         # the app on your computer, updating as you save
npm run check       # types
npm run build:test  # the build the tests use, then: node --test tests/shop.mjs
npm run build       # what goes live, in dist/
```

A push to `trunk` runs every test (`.github/workflows/tests.yml`). When they pass, `deploy-app.yml` beside it builds the app and puts it on GitHub Pages; when one fails, players keep the version they have.
