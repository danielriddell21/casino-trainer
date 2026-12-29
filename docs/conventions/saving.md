# Saving

- Everything lives in `localStorage` under `ct_*` keys through `ls()`. Keep existing key names: players' progress depends on them, and Settings → You → Move my progress copies every `ct_*` key.
- A hand or spin under way is saved in `ct_stake` before anything shows it (`bjStk`, `rlBook`), and carries on when the app opens again (`stkBack`, `bjFrom`): closing the app never loses a bet or takes one back. A save it can't read gives the bet back. New per-hand state must go in `HOLD`.
- Bets that are down but not played are not saved: closing the app takes them off the table, and their money never left the pot. Only an update keeps them, in `sessionStorage` for that one reload ([update ready](../implemented/update-ready.md)).
- `ct_arc` is After hours: best scores, which machines the player has been told about, what counts towards the others, and `owed`, the coins of a run that hasn't ended. They are paid when it does, or when the app next opens.
- `ct_me` is this phone's player ID and Table name (`me()`). It stays on the phone: Move my progress and Start again leave it alone.
- A progress code can come from anyone, so `pxClean` (`apps/shell/settings.ts`) takes every tag out of it but the coach's coloured words. A new saved text that is drawn with `{@html}` has to be safe the same way. The page's content policy is the second lock ([parts.md](parts.md)). A code never brings a player ID or a table with friends.
- Loading a code is all or nothing (`pxSwap`): if any of it can't be saved, what was on the phone comes back.
- A save the phone refuses fires `unsaved`: the player is told once, between hands (`saveWarn` in `apps/shell/start.ts`). The app also asks the phone not to clear its save (`navigator.storage.persist`).
- Change a stored shape with a one-off migration flag (as `ct_srmig` and `ct_pmig` do), not by renaming the key.
