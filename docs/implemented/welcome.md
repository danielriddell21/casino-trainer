# Welcome

Shipped: v2.0.0.

Designs: [welcome](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-welcome), [welcome tour](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-tour).

A one-off welcome for the v2 layout. Players coming from v1 get "Grand reopening" with what's new; new players get "Welcome to Casino Trainer" with what's there. It replaces the three intro cards.

- **Invitation**: the floor manager on a curtained stage above a short list, with Skip and Show me.
- **Tour**: sixteen short steps on the real app, one action each. Drag the chip to Practice, see the suggested set (Smart mix) and the drills, drag it on to History. There: go back a week (arrow or swipe), tap a day, tap a hand and close it, slide to Over time, then one step for each graph (right moves is left out in Clean mode). Still on History, pull down the strategy card, then the player card, which you swipe over to Settings and back. From there tap Shop, tap an item to try it on, see it in the window, and see what a locked one needs. Nothing can be bought, used or set on the way. The rest is dimmed and can't be tapped, and a ghost finger shows each move.
- **With a mouse (v2.4.4)**: the same sixteen steps say click where a phone says drag, pull or swipe, and the hand points at what to click: the page's name in the bar, the card, ⚙ and Flip back. `m` on a step in `WST` holds the words. The other gestures still work.
- **Example rounds**: History is empty for anyone new to v2, so the tour shows a made-up month and says so (`hDemo`, in `HX`). They are never saved or counted, and go when the tour ends.
- **End**: returning players get "You've got it" and Let's play. New players go to the notifications ask, if it applies, then the warm-up.

Dan picked a mix of two mock-ups: the invitation (says what changed) and the tour (v2 mostly changes how you move around, which is quicker to learn by doing). A set of cards to swipe through was dropped.

After 8 seconds on a step the player does themself, a Next button turns up that does it for them (`WAID`, `welAid`, v2.0.1), so no gesture can leave anyone stuck.

Skip tour asks "Leave the tour?" first, because one stray tap used to end it for good. It is seen once finished or skipped (`ct_v2`). Closing the app halfway shows it again.
