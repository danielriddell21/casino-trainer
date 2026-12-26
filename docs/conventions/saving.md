# Saving

- Everything lives in `localStorage` under `ct_*` keys through `ls()`. Keep existing key names: players' progress depends on them, and Settings → You → Move my progress copies every `ct_*` key.
- A hand or spin under way is saved in `ct_stake` before anything shows it (`bjStk`, `rlBook`), and carries on when the app opens again (`stkBack`, `bjFrom`): closing the app never loses a bet or takes one back. A save it can't read gives the bet back. New per-hand state must go in `HOLD`.
- `ct_me` is this phone's player ID and Table name (`me()`). It stays on the phone: Move my progress and Start again leave it alone.
- Change a stored shape with a one-off migration flag (as `ct_srmig` and `ct_pmig` do), not by renaming the key.
