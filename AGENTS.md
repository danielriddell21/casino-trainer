# Casino Trainer: notes for agents

A blackjack and roulette trainer for iPhone. One static page (`index.html`, no build step; the rules of both games are in `rules.js`, career mode in `career.js` and its music in `music.js`, friends in `friends.js`, Christmas in `christmas.js`), served by GitHub Pages from the `trunk` branch root. The old claude.ai copy is deprecated: don't update it.

## Ground rules

- Work on `trunk`. No branches or PRs.
- Commits are authored by Dan Riddell. No AI mentions or co-author lines in commits, releases or files.
- Every release gets a semver tag and a GitHub release with short bullet notes. Features bump the minor version, polish and fixes bump the patch.
- The version shown at the bottom of Settings is `APPV` in `index.html`: bump it with each release. `BUILD` beside it goes up with every push that changes the app and starts at 1 for a new version, so a phone can show which copy it has.
- Don't reformat `index.html`. It is dense on purpose: make small, exact edits.
- Never commit secrets. The VAPID private key lives only in Cloudflare.
- Ask before anything outward-facing: pushing, releases, Cloudflare changes.

## Feature docs

Before building a feature, check `docs/ideas/` and `docs/declined/`; after shipping one, add or move its file in `docs/implemented/` with the version. Reasons behind the standing rules are in `docs/decisions/`.

## Rules file

`rules.js` holds everything both games are decided by: the shoe, the strategy engine, which moves are open, what bots do, when the dealer stops, and what every hand, side bet and roulette bet pays. No page, no pot, no saving. The app, career mode, the tests and the table server all read it (`Rules`), so a rule lives there once. Raise `Rules.PROTO` when a change would make an older app disagree with the table server. Its loops are plain on purpose: opening the app runs thousands of hands through it.

## Table server

Both Cloudflare Workers live in `workers/`: `push` sends the reminders, `tables` runs a table for several players: Play mode with friends in the bots' seats, nothing more. The app reaches it through `friends.js`, loaded for everyone. It turns what the server says into `G`, or `RB` and `RBB` at roulette, and calls the normal `render()` and `renderR()`; hooks in `index.html` go through `frOn()` and `Friends`. A shared table runs by itself (25 seconds to bet); without one, nothing ever deals or spins by itself. Only the host can change game, by a vote. `ct_fr` is the seat: never move it to another phone. Rules to keep: the host is always first; everyone sees the host's card backs, table colour and felt design, and the rest stays each player's own; in a £2 colour clash the host wins and bots always differ; no phone is ever sent the shoe or another player's `id`; a friend's pin shows only if this phone knows it (`pinOf`: a trophy only once you have won it too), so career mode stays a secret, and their pot never shows on their card. See `workers/tables/README.md`.

## App map

The bottom bar has three pages: Play, Practice and History (`PGS`). Play and Practice are `<section>`s switched by `show()` from `NAV.g` (`bj` or `rl`) and `NAV.v`; History (`#hist`) serves both games. The help and the profile are two cards that hang from the top right (`hangCard`), tucked behind a casino chip in the corner (`#hold`). Pulled, the small card stays under the finger and grows into the big one while the chip lifts away (`c.draw`, `holdLift`).

| Area | What it is | Rules to keep |
|---|---|---|
| Play | Full table with a £200 practice pot (`WALLET`). Blackjack defaults: 8 decks, 3:2, no peek, stands on soft 17; side bets (Pairs, Top 3, 21+3) and bet-behind, with four seats for bots (Pro, Casual, Hunch player): an empty one is a card with a + between hands, and a seated one opens the player sheet (`showSeat`): their card, with Remove, over the felt for betting behind them. Between hands each seat shows its Behind spot. With no chips down, Deal and Spin become Sit out: the round plays without you, and nothing is paid, counted or saved. After each hand or spin, bets follow the After a hand or spin setting (`ride`); tapping the Bet spot after a hand adds the selected chip. Roulette: European single zero with half back on zero by default; tap a number for a straight bet, long-press for the bet ring. | Minimums: £10 a hand and £5 side bets; £2 an inside bet and £10 outside. When the pot is too low to bet, the main button becomes "Practice" and leads there. |
| Practice | Opens on a hub (`hubHTML`): today's goal and streak, one suggested set ("Fix 4 mistakes" or the mixed set), Learn (units), Drill and Challenge (Storm, Sudden death), the same in both games. Starting anything hides the hub for the table with a slim bar (`runBar`): name, one mark an answer, goal and ✕ to stop. After 10: Back to Practice or Go again. Right answers earn chips for the pot (as coins to tap when Practice coins is on; the hub has Collect for any left on the table). | One run at a time in each game: `SETS` (a set of 10, saved in `ct_setc`), or `UNIT`, `PLACE`, `STORM`, `SUD`, each with its game in `g`. Mistakes (`mistakes()`) are blackjack hands due again and roulette questions not yet right 3 times running. Practice is the main way to earn chips. Coin value scales with the streak (`coinMult`, capped at x3). The prize drops 25% of its full value every 5 seconds and halves if you open the strategy card, never below 25p, in 25p steps; the bar at the top of the table shows it. The clock waits behind "Tap when you're ready" ("Resume" mid-set) when you leave a set and come back, with the answer buttons greyed; starting the warm-up from its popup skips this. Prizes are paid as money: 25p and 50p bronze coins, £1 silver, £2 gold, £5, £10, £25 and £50 notes (paper with a coloured band). Shop coin skins change the finish, not the colour. |
| Strategy card | The white card at the top right (`#scard`, `#csheet`). Blackjack: chart (Hard, Soft, Pairs) with its key (H, S, D, Ds, Sp); roulette: Payouts and Bet plan; play mode and hint detail along the bottom. | The strategy chart and the coach must agree. The space above the chart explains one square (`CSEL`, `csTell`): the one tapped, or your hand while one is on the table. Nothing opens on top of the card. Opening it in Practice halves the prize. |
| Daily loop | Warm-up (10 hands and 3 payouts), streak, evening risk banner, streak-lost popup, daily wheel. | One warm-up a day; the streak counts days played, not wins. |
| Welcome | Shown once (`ct_v2`) on the first open of v2, and to new players in place of an intro: a curtain invitation (`welShow`), then a sixteen-step tour, one action a step, on the real controls (`WST`, `welStep`): drag the chip, the suggested set and the drills in Practice, drag on to History, in History go back a week, tap a day, tap a hand, slide to Over time, one step for each graph (made-up rounds, `HX`, never saved), then, still there, the strategy card, the player card (over to Settings and back), and into the Shop: try an item on, the window, a locked one. New players go on to the notifications ask and the warm-up. | Skip tour on every step, small and away from Next; it asks before leaving, and a double tap doesn't leave. Steps you do yourself grow a Next after 8 seconds (`WAID`), so nobody gets stuck. Nothing on the tour can be bought, equipped or set. Other popups wait while `WEL` is set. It never hints at career mode. If a control on the tour moves or changes, update its step. |
| Player card | The wallet (`#wal`, `#psheet`). Front (`pcDraw`, `#pfront`): pot and title over a faint portrait of the equipped floor manager, career mode with its trophy shelf once unlocked (`PCAR`, filled by `career.js`), the streak as stamps with gifts, the latest badges, Shop, and the ⚙ that turns it over to Settings. Tapping the streak, badges or trophies opens them on the card itself (`PCS`), never on a sheet. Up to 3 earned badges and trophies, in any mix, can be pinned over the pot (`ct_pin`, `pinSet`); a fourth takes the oldest one's place. | It takes the colour of the equipped frame (`--tier`, `--tink`). Nothing on the front scrolls. Nothing hints at career mode before the invitation; after it, only what has been won shows, plus one "?". Badges are earned, never bought. |
| History | Two tabs for the game picked in the header. Rounds: a week bar that pages back 4 weeks (tap a day to see only that day), then its sessions and every hand and spin; tap one for its cards, moves or bets. Over time: always 30 days, net and right moves (house edge a spin at roulette), and the best and worst day; tap one to open it in Rounds. | Rounds come from Play only: practice and career mode are never saved. They are kept 30 days (`HMAX`, 3,000 at most) in `ct_hist`. Clean mode hides the grades. Days before `H0` (`ct_h0`, the first day on v2) have only the old daily totals: right moves and edge show as hollow dots marked Estimate, rounds and net as unknown (`hOld`, `hNone`), never as zero or made up. |
| Shop | Its own full page over the header and the bar (`shOpen`, from the player card), with its name, your pot and a ✕ that goes back to the page and game you came from: a window that dresses a small table in the tapped item, over shelves: For you (ready to buy, nearly unlocked, won in career mode, yours), Table, Cards, Chips, Wheel, You (`SHG`). Flash sales and coin expiry live here. | Trying on changes nothing: only Use and Buy touch `SHOP.eq`. Buying has no popup, so Undo shows until the next pick. The career shelf and city names appear only once something is won there. Cosmetic only: nothing in the shop changes odds or payouts. Every item except its category's free default and Clear view (the colour-blind-friendly strategy card, free for everyone) unlocks (units, streaks, badges: `SHOPU`, floor managers `FMD`) before it can be bought; Christmas items are won, never sold (price 0); the Pit boss is free, the default and the app icon. |
| Career mode | Secret story in `career.js`, played on its own page (a shadow root over the app). The file loads only once the player has earned the invitation: 90% right over 200 hands and £10,000 net up at blackjack (`careerOk`), checked after each hand. Act 1: 7 venues from Blackpool to Las Vegas, each with 3 missions and a boss (10 hands each, bigger stack wins). Act 2: 4 dealer shifts. | Own money and save (`ct_career`): the main pot only changes when a boss or the last shift pays its prize, once. Same engine as the coach, on the default table rules, whatever the player's own rules are; one split a hand. Nothing in the app hints at it before the invitation, and later places and bosses stay hidden until reached. The secret badges and trophies (`SEC`) never show, count or hint before they are earned, and pay nothing. Real city names are allowed here only; the casinos are made up. Music (`music.js`): a tune for each map, each casino's missions and each boss, written as notes in `TUNES` and drawn on the phone, with no audio files; `tune()` in `career.js` picks the one for the screen. The first invitation stays silent. All tunes are our own: never copy a real one. |
| Christmas | 1 December to 5 January (`christmas.js`, loaded only then): snow on every page that everything moves, Santa hats, crackers, and presents for opening the app. See `docs/implemented/christmas.md`. | Off with one switch, and nothing of it runs outside the season. Snow never covers a word, a number or an icon. What is won is kept all year. A new control needs its words found by `warm` and its edges by `skins`. |
| Settings | The back of the player card (`setFlip`, `setFace`, `PBACK`): one list in four sections. Table (after a hand or spin, blackjack rules, other players, zero, £2 chip), Coach (play mode, hint detail, explain other players, tips hide after), Feel (animations, sounds, haptics, swipe gestures, seasonal effects, and in their own box, each with an Experimental pill: tap to drop the ball, turn the card and collect coins), You (daily goal, table name, reminders, move my progress, start again). The names printed at the top jump to a section (`setJump`) and follow the scroll (`setSpy`). | New options go in the section that matches their kind, with no description line under the name (Start again keeps its own, as it warns), as a row that shows its value and opens when tapped (`setPick`) or a switch (`setTog`). Anything that asks (reset, paste a code) opens in the list (`setAsk`), never on top of the card. |

## Coaching

- Play modes: Coach shows hints and mistake checks, Score counts right moves silently, Clean shows nothing.
- Hint detail (Short, Why, Maths) applies to both games. Short gives the answer, Why adds the reason, Maths adds the numbers.
- Stake advice is about 5% of the pot a spin or hand; the coach warns above 10% and, in Coach mode, asks with the big-bet panel.

## Settings and what they change

Defaults are in `DEF` and `RULES`; saved choices in `ct_set` and `ct_r`. Anything new must respect these:

| Setting | Values (default first) | When it is... |
|---|---|---|
| Table rules (`RULES`) | 8 decks, no peek, stands soft 17, double any, double after split, continuous shuffle | Changed: the house edge, strategy chart, coach and drills all follow it. |
| Zero on even-money bets (`partage`) | Half back, Lose all | Half back: zero returns half of red/black, odd/even and high/low; the coach and payouts include it. |
| Other players (`bots`) | 2, Pro and Hunch player | Settings only sets how many; who they are is picked at the blackjack table. `bots` is the four seats by number, `''` for an empty one. From left to right they are 3, 1, 2, 4 (`SEATS`), so the first two sit in the middle. The seats on the blackjack table change the same list, so the two always agree (`seatSync`). You are always dealt first and act first, then the others from left to right. `others()` is the one list of players for both games; at roulette they bet their own £2 colour on the layout (`RBB`), whether you bet or sit out, and never touch your bets, pot or stats. |
| Play mode (`level`) | Coach, Score, Clean | Coach: tips, mistake checks and the big-bet panel. Score: grade after each hand or spin, no hints. Clean: no hints or grades. |
| Hint detail (`detail`) | Why, Short, Maths | Changes how much every hint says, in both games and the payout quiz. |
| Explain other players (`explain`) | Every move, Mistakes, Off | Off: bots play without pausing. |
| After a hand or spin (`ride`) | Let it ride, Clear, Auto rebet | Let it ride: winning and pushed bets stay, lost ones are swept (`bjSweep`, `rSweep`; half back on zero counts as lost). Clear: every bet comes off. Auto rebet: the whole bet goes back on. Lives in the Table section. |
| Tips hide after (`tiph`) | 10s, 5s, 2s, Never | How long a tip stays. Never: it stays until tapped or the next hand or spin. |
| Animations (`anim`) | On, Fast, Off | Fast: shorter spins and deals. Off: no animation or celebration; results show at once. |
| Haptics (`hap`) | On, Off | Off: no vibration anywhere. |
| Sounds (`snd`) | On, If no haptics, Off | Game sounds only: cards dealt, ball spin and landing, chips for a win in Play, coins in Practice. If no haptics: they play only when the phone can't vibrate or haptics are off. It was the default before v2.0.0; `ct_sndmig` moved it to On once. |
| Career music (`mus`) | On, Off | Off: career mode plays no music, and `music.js` isn't loaded. The row shows only once career mode is open and while Sounds is not Off, which silences the music too. |
| Swipe gestures (`swipe`) | On, Off | On: swipe between pages, tabs and games. Off: the chip bar still drags and the cards still pull. `ct_swmig` switched it on once for everyone (v2.0.0). |
| Drop the ball (`xdrop`) | Off, On | On: the ball circles until you tap the wheel. |
| Dealer's last card (`xrev`) | Off, On | On: you tap to turn the dealer's last card. |
| Your £2 (`ct_c2`) | Match the chip set, or one of 5 colours | The colour you prefer: everyone at a table has their own (`c2Deal`): the host keeps a colour two people like, and bots take what is left. Match: the equipped set colours it (purple on Classic). A colour: shown in the equipped set's own style, career ones too (`C2S` holds the versions, `c2Look` draws the swatches): softened on Pastel, lit up on Neon, metal on Platinum, edge and number on Noir, deep on the career sets. A new set needs its version here. |
| Practice coins (`xcol`) | On, Off | On: right answers drop the money pieces on the table to tap one by one; off, they fly straight to the pot. |
| Seasonal effects (`xmas`) | On, Off | Off: no snow, hats or crackers at Christmas. Turning it off earns a badge. |
| Shake gestures (`xshk`) | On; on iPhone Off at every start | Shown in season only, as clearing the snow is all it does so far. Off: shaking does nothing. iPhone forgets its motion permission each time the app closes, so only this switch and a one-time popup (`shkTell`) ask (`shkGet`): never ask at the start or from any other tap. |
| Daily goal | 20, 10, 40 correct answers | Sets what keeps the streak. |
| Table name | None, or one of 12 names (`NAMES`) | What friends will see at a shared table. A fixed list, so nothing needs moderating. |
| Notifications | Off, On (Home Screen app only) | On: the Worker sends reminders; see Push notifications. |

## State

- Everything lives in `localStorage` under `ct_*` keys through `ls()`. Keep existing key names: players' progress depends on them, and Settings → You → Move my progress copies every `ct_*` key.
- A hand or spin under way is saved in `ct_stake` before anything shows it (`bjStk`, `rlBook`), and carries on when the app opens again (`stkBack`, `bjFrom`): closing the app never loses a bet or takes one back. A save it can't read gives the bet back. New per-hand state must go in `HOLD`.
- `ct_me` is this phone's player ID and Table name (`me()`). It stays on the phone: Move my progress and Start again leave it alone.
- Change a stored shape with a one-off migration flag (as `ct_srmig` and `ct_pmig` do), not by renaming the key.

## Layout

- Pages are fixed size with no scrolling. Test at 393x737 (iPhone).
- Portrait is locked: `tests/portrait.mjs` must pass with zero pixel changes. Rebaseline (`UPDATE=1`) only for a portrait change the user asked for.
- Landscape (any landscape screen): the chip bar sits in the header; table on the left, full height, with the chip rail ("On table" and chips) inside the felt along its bottom edge; stats top right and buttons bottom right, Deal/Spin last. The Practice hub is two columns: suggested set and Learn on the left, Drill and Challenge on the right. The two cards hang on the right, never wider than 440px, with the table still showing beside them; closed, they hang low from the chip, so a pull can start clear of the top edge. History has Rounds / Over time as a side menu on the left, with the page beside it, 680px at most; on phones the strategy card is two columns (chart left; the explanation, key and switches right) and Settings puts its section names in a column on the left. A sheet (a round in History, another player) is a floating box, centred, that scrolls inside. Big screens zoom `.wrap`, `.nav`, tips and panels together (`lzoom()`, `--z`, up to 2x; tip and panel positions divide by `--z`); reading pages (History, the two cards, Shop, popups) stop at 1.35x (`--zt`). The Shop is two columns: window left, shelves right. All landscape CSS goes in the one `@media (orientation:landscape)` block after the nav styles, never in shared rules.
- Keep blackjack and roulette aligned: same header, table frame, chip bar and button row, with the same wording where the meaning is the same. Blocks keep a fixed size so switching games or states doesn't shift anything (player card 92px, chip bar 46px, button row 49px).
- Keep on-screen text short: one line where possible, and don't wrap a line that would fit.
- The header holds the game switch, player card and strategy card. Settings is the back of the player card: ⚙ or a sideways swipe turns it over, Flip back, Escape or another swipe turns it back, and the card always opens on its front. Controls that belong in the header stay there, not on the tables.
- The chip bar is drawn from one number, `CP` (0 Play, 1 Practice, 2 History): the chip rolls, changes colour (red, blue, green) and the gold bar slides with it.

## Gestures

Each gesture has one owner. Check a new one against this table and add it to `tests/gestures.mjs`.

| Where | Gesture | Does |
|---|---|---|
| Game switch | Drag sideways | Changes game, on every page. In Play at a shared table it asks the others (host) or asks you to leave (guest) |
| Everything between the header and the bar | Swipe sideways | Changes page. Not in the 22px at the screen edges |
| Roulette board and racetrack | Swipe sideways | Changes page and never bets; a tap bets, holding a number opens the bet ring |
| Answer buttons, Hit and Stand in a live hand | None | Taps only |
| Practice answer card | Swipe left | Next question |
| Chip bar | Drag, flick | Changes page, one page a flick; works with swiping off |
| Two cards, and the chip they hang from (it moves the nearer card) | Pull down, swipe up. In landscape a pull to the left opens them too, because a pull down from the top edge is Control Centre's on iPhone | Open and close; long pages scroll inside; work with swiping off |
| Play mode and hint detail on the strategy card, Rounds / Over time in History | Drag sideways; up and down for Rounds / Over time in landscape, where it is a side menu | Slides the switch (`csSlide`); works with swiping off |
| Week bar in History | Swipe sideways | Changes week (`hwkSwipe` on the whole box, not native scrolling, which iPhone blocks under the tour's cover); works with swiping off |
| Strategy card open (above those switches) | Swipe sideways | Changes tab |
| Player card open, either side | Swipe sideways | Turns it over: Settings is on the back. Not in the 22px at the screen edges |
| Streak, badges or trophies open on the player card | Swipe right | Goes back to the front of the card |
| Settings, the back of the player card | Swipe up and down | Scrolls the list. How many other players slides sideways and never turns the card |
| Round details and other players (the sheets) | Swipe down | The sheet follows the finger and closes. A long one scrolls back to its top first |
| Career map | Swipe sideways | Slides between UK and International (`slide`, `glide`), once both are open; before that it only gives a little, and shows nothing. Not in the 22px at the screen edges |
| UK / International above it | Drag sideways | Slides the switch (`csSlide`); works with swiping off |
| A career venue or the shifts, open | Swipe down; to the right in landscape, where it sits at the side | Closes it. A long one scrolls back to its top first |
| Every page, in the Christmas season | Shake the phone | Slides all the snow off (`xMotion`, `xAva`): four hard pushes, each against the last |
| Shop | Swipe a shelf or the tabs sideways | Scrolls them; leave with ✕ |

Nothing changes page or game while the wheel spins. Two fingers never zoom, on any page or popup, and a text box needs a font of 16px or more, or iPhone zooms in when it is tapped. Anything that slides sideways sits in a clipped box (`.wrap`, `#hist`, `#hang`): a fixed element that leans past the screen edge lets iPhone drag the whole page. A drag up or down that scrolls nothing is stopped in one place (the `touchstart` and `touchmove` pair before `hangCard`), or iPhone bounces the page and the top bar with it: a new list that scrolls needs `overflow:auto` and `overscroll-behavior-y:contain`, and nothing else.

## In-game messages

Pick the lightest one that does the job.

| Type | Looks like | Use for | Goes away |
|---|---|---|---|
| Popup | Centred card over a dimmed page | Things that need an answer before play: the welcome, the notifications ask, daily wheel | Only when answered |
| Tip | Card at the top inside the table, gold label (Result, Coach, Spin, Dealer, Table) | Information: results, hints, warnings | After the Tips hide after time (10s default), on tap, or when the next hand or spin starts |
| Panel | Card at the bottom of the table with two buttons | A choice mid-play: mistake check ("Keep stand / Use hit"), big bet, tipping the dealer | When a button is tapped or the next hand or spin starts |
| Toast | Small gold pill under the header | Rewards and short status: coins, sale started | After about 3 seconds |

- In panels the recommended action is the gold (primary) button, on the right.
- The equipped floor manager voices every message type. Popups, panels (`fmPan`) and the reset confirm put the text in a speech bubble beside their figure (`fmPop` drops the leading emoji); tips lead with their face (`fmTip`: wow for a win, sad for a loss or warning, happy otherwise); toasts (`fmToast`) and the streak-risk banner start with it. The intro cards keep their own icons.
- Tips and panels are body-level elements positioned over the table, so the table's own stacking can't hide them.

## Dark patterns

The app copies casino tricks on purpose, so players learn to recognise them. Keep them within these limits:

- Only practice chips are ever at stake. Nothing involves real money.
- Never state something false about the odds. A trick may imply luck but must not claim it. Example: tipping the dealer starts a "Feeling lucky" glow on the Play table for the next hand or spin, and the odds don't change.
- Always offer a way out. The notifications popup has Skip next to Continue, and the phone's own permission prompt is the real consent.
- Coaching must stay honest. The coach tells players the truth (zero is the house edge, streaks don't matter, keep stakes at about 5% of the pot) even when a trick nearby suggests otherwise.
- Add new tricks only when asked, and list them here.

Current tricks: dealer tipping with "Feeling lucky" (offered after a win, and by tapping the spare-pence coins that sit before the chips; the chips shrink to 34px while they show), the "Continue" wording on the notifications popup, the Emoji boss manager that unlocks only while notifications are on, guilt nudges in ignored notifications, flash sales and coin expiry in the shop, and random events in Play and Practice (coin rain, scratch card, gold chip, bonus wheel, slot machine) that only happen with the coach off, only after a win or a right answer, and come more often the more you get in a row (`evPlay`, `evCheck`; see `docs/implemented/random-events.md`). Play prizes run from 25p to a rare £100 and never pay back more than 75% of what the house edge takes. The floor manager also nudges you to switch the coach off for bonuses (`coachAsk`: after 25 hands or spins in Coach, then every 100, three times at most, always with Stay in Coach). The daily spin stages a near miss (40% of prizes under £5 stop at the edge of a £10+ slice, "so close…") and offers a paid re-spin (£5, worth less on average, gives up the prize shown); it always has Skip. The floor manager's slot machine (a random event, `slotShow`) gives one free pull that always pays; 40% of pairs are staged as a near miss (two 7s, the third rolls slowly past the line and a winking manager face lands instead, "So close…"), and in Practice Pull again costs £5, is worth less on average and gives up the prize shown. A lost streak brings a guilt popup from the floor manager and a paid repair that doubles in price each use. Down £30 in a Play session brings the "Rough run · Win it back" popup (2× Practice coins for 10 minutes, with No thanks). Christmas crackers come with a blackjack or a winning number and pay 25p to £1. The Bullseye and Lucky dip badges reward luck, not skill, on purpose.

## Push notifications

- Settings has one on/off switch. The Cloudflare Worker chooses the times, with a daily cap and quiet hours. Texts are in the floor manager's voice, signed 🎩, with guilt levels for ignored pushes (`voice()` in `workers/push/worker.js`).
- Changes to `workers/push/worker.js` only go live when the Worker is redeployed in Cloudflare.
- The page needs `PUSHCFG` (Worker address and public VAPID key) and only offers notifications in the Home Screen app.
- The "Stay in the game" popup asks once: new users see it after the welcome, existing users on their next open if they never decided.
- Worker setup and its env vars are in `workers/push/README.md`. To send a test notification, add `"test":true` to a phone's KV entry.

## Testing

- Every push runs all of these on GitHub (`tests.yml`) except the portrait lock, which needs the fonts its pictures were made with. Add a new test file to its list.
- Worker: `node --test workers/push/test.mjs`. Table server: `node --test workers/tables/test.mjs`.
- Portrait lock: `node --test tests/portrait.mjs` (about 2 minutes). Landscape fit (no scroll, tabs in the header, stats clear of buttons, from iPhone SE to 1080p): `node --test tests/landscape.mjs`.
- Gestures: `node --test tests/gestures.mjs` (about 25 seconds): real touch events on every swipe, drag and hold. History: `node --test tests/history.mjs`. Shop: `node --test tests/shop.mjs`.
- Practice: `node --test tests/practice.mjs` (about 30 seconds): every drill, unit and challenge in both games, saved sets, mistakes and the warm-up.
- Pot counter: `node --test tests/counter.mjs` (about 30 seconds): the pot goes up as each chip or coin lands, in both games. Draw the pot with `walDraw()`, never straight from `WALLET`, so money still in the air (`FLY`) isn't counted early.
- Chips: `node --test tests/chips.mjs` (a few seconds): every chip value in every set and edge, and the £2 colour setting.
- Strategy chart: `node --test tests/chart.mjs` (about 10 seconds): mastered and weak squares stand out and every letter stays readable, in every strategy card look.
- Settings: `node --test tests/settings.mjs` (about 10 seconds): every row saves, the section names, reset, moving progress and both sides of the card.
- Welcome: `node --test tests/welcome.mjs` (about a minute): the invitation and tour for returning and new players, every skip, and every screen fitting.
- Player card: `node --test tests/card.mjs`: stamps, badges, trophies, career mode staying secret, and every size fitting.
- Career mode: `node --test tests/career.mjs` (about 40 seconds): the unlock, a bot playing every venue and shift, prizes paid once, and every screen fitting.
- Career music: `node --test tests/music.mjs` (about 40 seconds): every bar adds up, every tune is as loud as the rest, the right one plays on each screen, and the switch.
- Christmas: `node --test tests/christmas.mjs` (about 30 seconds): the dates, prizes, setting, and snow staying off words. The other tests run out of season (`tests/season.mjs`: seed dates with its `now()`); `XMAS=1` in front of one runs it with Christmas on.
- Friends: `node --test tests/friends.mjs` (about a minute): phones at one table through the real table server code, dropping off, the pot, and every screen fitting.
- Seats: `node --test tests/seats.mjs` (about 30 seconds): adding and removing players, betting behind them, Settings and the table agreeing, everyone with their own £2 colour, and sitting out a round in both games.
- Rules: `node --test tests/rules.mjs` (a few seconds). Closing the app mid-hand or mid-spin: `node --test tests/resume.mjs` (about 30 seconds).
- Table clearing: `node --test tests/sweep.mjs` (a few seconds): cleared like a real dealer, on copies (`offTake` before the redraw), so the next hand never waits. Hands are scooped into one stack in dealing order, turned face down and off to the left (`offCards`); lost bets go to the dealer's tray (`offLost`); losing roulette chips gather into a pile past the zero (`offSweep`).
- Page: drive it with Playwright at 393x737 and in landscape (852x393) and check for page errors. Exercise both games, Practice, Settings and the drop-the-ball and dealer-reveal taps.
- After a push, check SonarCloud has no new issues and the live site serves the new commit.
