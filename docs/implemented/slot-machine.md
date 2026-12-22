# Floor manager's slot machine

Shipped: v1.7.2. Replaces the "floor manager stops by" tip, which paid coins like coin rain.

- One of the four Practice random events (`evCheck`): the floor manager offers "One on the house", a free pull on a three-reel slot.
- Reels hold the four suits, 7s, the equipped floor manager's face and one other manager's face. Pull the lever or tap Pull; reels stop left to right with a tick haptic and sound.
- The prize is drawn first (`SLP`), then the reels are set to show it: no line 25p, 50p or £1 (55%), a pair £3 (33%), three of a kind £10 (9%), three 7s £25 (3%). Free pulls scale with the streak coin multiplier (`coinMult`).
- Near miss: 40% of pairs show two 7s while the third reel rolls slowly and a 7 stops just under the line, with a winking manager face on it. The floor manager winks: "So close…". It pays the pair prize.
- Pull again costs £5, pays unscaled prizes (about £2.70 on average) and gives up the prize shown. Collect is always there.
- Casino tricks (near miss, paid re-pull) are listed in `AGENTS.md`. Only practice chips; nothing changes the games' odds.
