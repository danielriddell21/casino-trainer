# Floor manager's slot machine

Shipped: v1.7.2. Replaces the "floor manager stops by" tip, which paid coins like coin rain.

- A random event in Practice, and in Play since v1.7.5 (see `random-events.md`): the floor manager offers "One on the house", a free pull on a three-reel slot.
- Reels hold the four suits, 7s, the equipped floor manager's face and one other manager's face. Pull the lever or tap Pull; reels stop left to right with a tick haptic and sound.
- The prize is drawn first (`EVT.slot`), then the reels are set to show it: no line 25p or 50p (27%), a pair £1 or £2 (60%), three of a kind £5 or £10 (12.5%), three 7s £25 (0.5%). Three 7s always show the best prize this pull can pay: £10 in Practice, less in Play while the house budget is small. Below £5 the machine says "Win up to" instead.
- Near miss: 40% of pairs show two 7s while the third reel rolls slowly and a 7 stops just under the line, with a winking manager face on it. The floor manager winks: "So close…". It pays the pair prize.
- Pull again (Practice only) costs £5, pays about £1.80 on average and gives up the prize shown. Collect is always there.
- Casino tricks (near miss, paid re-pull) are listed in `AGENTS.md`. Only practice chips; nothing changes the games' odds.
