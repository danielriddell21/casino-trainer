# Gestures

Designs: [swipes](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-swipes).

![Swipe the page, pull a card down, taps only for moves, hold a number](../images/gestures.webp)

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
| Small strategy card at a career table, once taken | Pull down; to the left in landscape | Opens it |
| The strategy card open there | Swipe up; sideways | Puts it away; changes side |
| Every page, in the Christmas season | Shake the phone | Slides all the snow off (`xMotion`, `xAva`): four hard pushes, each against the last |
| After hours | Swipe sideways | Goes to the next machine; works with swiping off, and nothing under it moves |
| Pit Run | Swipe sideways, or tap a lane | Changes lane, one lane a swipe, as soon as the finger has moved 24px; works with swiping off |
| Cut the Deck, during a run | Swipe any way | Cuts what the finger passes through. Works with swiping off, as it is how the game is played |
| Shop | Swipe a shelf or the tabs sideways | Scrolls them; leave with ✕ |

With a mouse the same drags work and are held on to until the button is let go, wherever that is (`addSwipe` captures it, v2.4.4). A finger needs no such thing. Every gesture also needs something to click: `tests/mouse.mjs`.

Nothing changes page or game while the wheel spins. Two fingers never zoom, on any page or popup, and a text box needs a font of 16px or more, or iPhone zooms in when it is tapped. Anything that slides sideways sits in a clipped box (`.wrap`, `#hist`, `#hang`): a fixed element that leans past the screen edge lets iPhone drag the whole page. A drag up or down that scrolls nothing is stopped in one place (the `touchstart` and `touchmove` pair before `hangCard`), or iPhone bounces the page and the top bar with it: a new list that scrolls needs `overflow:auto` and `overscroll-behavior-y:contain`, and nothing else.
