# After hours

Shipped: v2.5.0, with Pit Run.

Designs: [the arcade](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-MiniLobby), [Pit Run](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-MiniRunners). What is planned next is in [the idea](../ideas/after-hours.md).

Secret games that ask the same things Practice does, in blackjack and roulette.

## The arcade

- A row at the foot of the Practice hub opens the casino after closing. Swipe, or use the arrows, to go from machine to machine.
- A closed machine is under a dust sheet, with its name, a clue, what to do and how far you are. Its button starts the practice that opens it.
- An open one is lit and plays by itself. The floor manager says once when a machine opens, when no set is running.
- How to play shows the first time at each machine, in each game.
- Pause with the button at the top left or Escape. Leaving the app pauses it.
- Coins pay like the rest of Practice, when the run ends. Wrong answers go to Mistakes, and the end card lists up to three to look at again.
- Each machine keeps a best score for each game.

## What opens a machine

Counted all the time in `apps/practice/after-hours.ts`, from what was already saved where it could be: the best Storm and Sudden death, the longest run of right answers, quick answers in a row, days practised and mistakes fixed.

## Cut the Deck

Opens with 15 right in one Sudden death. It has [its own page](cut-the-deck.md).

## Pit Run

- Opens with 15 right in one Storm.
- Three lanes down the casino carpet, each ending in a gate with an answer. Swipe, tap a lane or press the button with the answer.
- A wrong gate trips you and brings the pit boss. Three right in a row and he loses you. A second wrong one before that ends the run.
- A gate comes every 6.5 seconds at first, and down to 2.9 as you get them right.
- The coins on the carpet are points. Only right answers pay.
- With Animations off there is no carpet: the question, three answers, then Next, with the same rule for the boss.
