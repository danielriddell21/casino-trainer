# Settings and what they change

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
| Text size (`text`) | Normal, Large | Large: tips, panels, popups, the words on the strategy card and the Settings list grow by 15 to 20% (`apps/shell/styles/text-size.css`). Tables keep their size, so they still fit. |
| Animations (`anim`) | On, Fast, Off | Fast: shorter spins and deals. Off: no animation or celebration; results show at once. The iPhone's Reduce Motion does the same (`motionOff()`, and `pace()` for how long a movement takes, in `packages/state/core.ts`). |
| Haptics (`hap`) | On, Off | Off: no vibration anywhere. |
| Sounds (`snd`) | On, Off | Game sounds only: cards, chips, the ball, coins, ticks for switches, and chimes for answers, prizes and your turn. The list is in [sounds and haptics](../implemented/sounds-and-haptics.md). Until v2.4.1 it could also be If no haptics, the default before v2.0.0: at the start `ct_sndmig` moves the old default to On, and a player who had picked it gets On or Off, whichever they were hearing. |
| Music (`mus`) | On, Off | Off: the shop and career mode play no music, and `packages/state/music.ts` isn't loaded. One switch for both, so it says nothing about career mode. The row shows while Sounds is not Off, which silences the music too. |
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

![Where cards, lost bets and winnings go, and the Animations setting they all follow](../images/movement.webp)
