# Settings on the player card

Shipped: v2.0.0. Before that, Settings was its own page with four tabs.

Designs: [settings](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-settings), [text size](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-review).

- Tapping ⚙, or swiping the card sideways, turns the player card over; the same swipe or Flip back turns it back. Settings is printed on its back, in the colours of the equipped frame, with your title as the signature.
- It is one list in four sections: Table, Coach, Feel and You. A row shows its value; tapping it opens the choices under it. The section names at the top jump to a section and follow the scroll.
- The Lab tab is gone. Practice coins, drop the ball and dealer's last card are in Feel, in their own box, each with an Experimental pill. The daily goal, reminders, moving progress and the reset are in You.
- Text size (v2.4.5): Large grows tips, panels, popups, the words on the strategy card and this list by 15 to 20%. The tables keep their size, because a small iPhone has no room for a bigger one. Pinching to zoom stays off, so swipes work cleanly (`apps/shell/styles/text-size.css`).
- Reset is a plain row, "Start again", that asks in the list. Holding the ⚙ no longer resets.

## Why

Dan didn't like a sheet sliding up on top of a card, so nothing opens over the back either: questions and the progress code open inside the list.

## Options considered

The old full page with tidier tabs, one list on the front of the card, and the reset at the foot of the player card under the badges. For the section names: a black magnetic stripe (too heavy), no names at all, and a rounded switch.
