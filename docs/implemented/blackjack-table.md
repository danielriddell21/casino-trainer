# Blackjack table

Shipped: v0.1.0, refined through v1.5.1.

- 8 decks, 3:2, no peek, dealer stands on soft 17, double any two, double after split, continuous shuffle. All editable in Settings → Table.
- Side bets: Pairs, Top 3, 21+3 (v0.2.0 results), and bet-behind (`player-sheet.md`). Chips stay where you bet them; cards sit between side bets and the main bet (v0.3.0).
- Bot seats (`BOTT`): Pro plays perfectly, Casual slips about 1 in 5 moves, Hunch player never hits 12 or more and splits 10s. No insurance is offered. 0 to 4 players. You are always dealt first and act first, then the others from left to right (until v2.1.6 you chose first, middle or last). Since v2.1.6 the table always shows four seats: tap a + to add a player, or a player to remove them. Settings → Table → Other players only sets how many there are (v2.2.0: names and types used to be there too, and are now picked at the table), filling the middle two first, then the left, then the right. A name goes with its seat, so nobody is renamed when someone else leaves. "Explain other players" can pause on each move.
- Minimums £10 a hand, £5 side bets. Chip text reads "On table £X / £10 a hand · £5 side bets" to match roulette (v1.1.1).
- Dealer's last card can be tapped to turn (a Feel setting), with a haptic (v1.1.2).
- Your last bet, side bets and bet-behind stay on the table after a hand: Deal plays them again, a chip opens them to change, Clear returns them to the pot (v1.5.1).
- After a hand or spin setting (Table tab): Let it ride (default; winners stay, losers swept), Clear, or Auto rebet. Tapping the Bet spot after a hand adds the selected chip (v1.5.5).
- With no chips down, Deal becomes Sit out while other players are at the table: they play the hand without you. Nothing is paid, counted, graded or saved, and a Feeling lucky glow waits for your next bet. Roulette's Spin does the same, and only the number joins the strip (v2.1.6).
- Closing the app never changes a hand or spin: it carries on with the same cards, or pays the number it landed on, when you come back. Before, reopening gave the bet back, even on a hand already lost (v2.1.6).
