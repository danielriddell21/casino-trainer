# Career mode

Shipped: v1.8.0. Kinder cards and music: v2.3.0. A secret story. Code: `apps/career/index.ts`. Tests: `tests/career.mjs`.

Designs: [first round](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-career), [final](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-career2), [felts and bosses](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-career3), [swipes](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-careerswipe).

![The story from invitation to finale](../images/career-story.webp)

## Getting in

After a blackjack hand, a player with 90% right moves over 200 hands who is £5,000 net up at that moment gets a sealed letter over the table (£10,000 until v2.4.5). "Not tonight" keeps it on the player card, where a black and gold panel opens career mode from then on. Nothing mentions it before that.

## Act 1: the player

| Venue | Minimum bet | Boss | How they bet | Prize |
|---|---|---|---|---|
| Blackpool | £5 | Candyfloss Kit | Always the minimum | £25 |
| Manchester | £25 | Sonny Mills | Big when ahead | £50 |
| Edinburgh | £100 | Dr Munro | The same every hand | £100 |
| London | £500 | Lord Ashby | Triple the minimum | £150 |
| Monte Carlo | £2,500 | Le Comte | Doubles after a loss | £250 |
| Dallas | £5,000 | Ruby Vance | A tenth of the stack | £350 |
| Las Vegas | £10,000 | The Legend | Four times the minimum | £500 |

You start each table with 20 minimum bets. Three missions open the boss table: 10 hands each against the dealer, bigger stack wins. Going broke restarts that table only. Stars follow right moves: 90% for two, every move for three. Each boss invites you to the next place by letter, signed with an initial, and stays a silhouette until their missions are done.

A move is right if the strategy chart says so, or if it costs less than half a penny for each £1 bet with the exact cards held. A tap in the first 0.3 seconds after cards are dealt is ignored, so a double tap never plays a move nobody chose. On a mission for right moves in a row, a wrong move starts the count again, unless the count is already reached: then it stays for the rest of the hand.

Swipe the map to go between UK and International, or slide the switch above it. A venue swipes down to close, or to the right in landscape. Until London is beaten there is only the UK, and a swipe doesn't give the rest away.

### The strategy card

Shipped: v2.4.8. After three failed tries at one table (out of chips, beaten by the boss, or walking out while down), the player is offered a strategy card for it. Code: `apps/career/strategy.ts`. Designs: [the offer and three cards](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-StrategyOffer).

- It is only an offer. The out of chips and boss popups carry it from the third try on; after walking out it asks every third time.
- It costs something, and the offer says so: a win with it earns 1 star at most and doesn't count for No earpiece, and taking it ends a Gambler Mastermind run. A better score from before stays.
- It is kept, through closing the app, until that table is won. A replay is without it and can earn three stars.
- A small card by the chips. Tap it or pull it down (to the left in landscape) for the whole chart: Hard, Soft and Pairs. It says what you hold but lights no square: finding it is up to the player.
- Failed tries are in `ct_career` as `f`, and the tables with the card out as `card`.

### Kinder cards

Career tables deal a little kinder than a real casino, and the felt says so. Only your first two cards and the dealer's first card are helped (`opening` in `apps/career/index.ts`):

- On missions for doubles or soft hands they are dealt twice, and the set that suits the mission counts.
- At every table, one hand in four is dealt twice and the better set counts. That is worth about 6% a hand to a player who makes every right move.

Every later card is a plain draw, so the coach's advice stays right. Play and Practice are not touched. With minimum bets and every move right, the middle player needs about this many hands, tries that went broke included:

| Mission | Plain cards | Kinder cards |
|---|---|---|
| Win 2 doubles (Edinburgh) | 37 | 19 |
| Win 3 doubles (Monte Carlo) | 59 | 31 |
| Win 3 soft hands (Dallas) | 66 | 38 |
| Finish 10 minimum bets up | 193 | 93 |

Bosses get only the one hand in four: you win up to 6 more tries in 100, depending on the boss.

## Act 2: the dealer

The Legend offers a job. Four timed shifts: draw to 16, stand on 17, settle three bets, spot late chips and handle one awkward customer. Finishing pays £1,000.

## Rewards

Paid once; replays only earn stars. Each boss gives a badge, a trophy for the shelf on the player card, themselves as floor manager, a felt design, a card back or chips, and one existing shop item. See the [shop](shop.md), [badges](badges.md) and [floor managers](floor-manager.md).

## Secret badges and trophies

Shipped: v2.1.6. A nod to the bonus challenges of GTA Online's heists: finishing fast and unhurt, keeping the same crew, and doing the lot in order without losing a life. The names and pictures are our own. The three easier ones are badges and the three hardest are trophies, which join the shelf. Winning one brings a popup of its own after the win. They pay no money.

Since v2.4.8 the ones still to win stand greyed out on the player card once career mode is unlocked, badges with the badges and trophies on their shelf, each with a name, a clue and how far you are (`secretFar`). Before the invitation nothing shows. A clue never says how many casinos or bosses there are. The "?" on the shelf stays until every trophy is won. Options considered: dark shapes with no name, or a P.S. in the boss letters.

| Reward | How |
|---|---|
| 🧤 Clean gloves | Three stars at all four tables of one casino. Stars from before count |
| 🎧 No earpiece | Win all four tables of one casino without the strategy card, in any order |
| 🏃 Quick exit | Clean out a boss before the tenth hand |
| Not a scratch (trophy: a sealed first aid box) | Clear a casino's four tables in order without going broke, losing to its boss or walking out while down |
| Same crew (trophy: a framed crew photo) | Beat all seven bosses with the same floor manager on. The last win at each boss counts |
| Gambler Mastermind (trophy: a golden boss in dark glasses) | All 28 tables in order, Blackpool to Las Vegas, without the strategy card, with the same floor manager and never going broke |

The full run starts with a win at the first Blackpool table. Going broke at any table, or walking out with less than you came with, sends it back to the start. Losing to a boss doesn't, and neither does leaving while level or up, or replaying other tables. A win with the strategy card or another floor manager doesn't move it on. Replays count, so a finished story can still earn all six. Progress is in `ct_career` as `x`, earned ones as `sec`.

## Music

A tune for each map, each casino's missions and each boss, 16 in all, in `apps/career/tunes.ts` and played by `packages/state/music.ts`. A boss plays in the style of their casino, only faster and tenser. Dealer shifts and the job offer use the Las Vegas one. They stop when you leave career mode or put the app away, and Music in Settings turns them off, with the shop's (called Career music before v2.4.1).

| Place | Missions | Boss |
|---|---|---|
| Blackpool | Fairground organ waltz | The same organ, gone frantic |
| Manchester | Northern soul | Showman piano and brass |
| Edinburgh | Slow air on a whistle and harp | Fast reel with fiddle and pipes |
| London | Late-night club jazz | Harpsichord, strings and drums |
| Monte Carlo | Accordion waltz | Tango |
| Dallas | Porch country with banjo | Western showdown |
| Las Vegas | Casino big band | Neon synths and brass |

The UK map has an easy travelling tune and the international one a bossa nova. The tunes are written as notes and drawn into a loop on the phone, two bars at a time, so one starts in under a second and there are no audio files to download.

## Credits

Map shapes: Natural Earth (public domain). Letter font: Pinyon Script (SIL Open Font License).
