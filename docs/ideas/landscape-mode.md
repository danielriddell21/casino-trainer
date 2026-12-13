# Landscape mode

The app is laid out for a portrait phone (tested at 393x737). On desktop, on a landscape phone and in the claude.ai copy (about 800x530) it doesn't use the space well.

## Ideas

1. **Phone frame on desktop.** The portrait app sits centred at its fixed size, with felt or the shop theme filling the rest. Smallest change.
2. **Scale to fit.** The 393x737 layout scales to the window height. Sharp on desktop; on a landscape phone it comes out about 40% size and is unusable.
3. **Two-column landscape.** Table on the left; stats, chip bar and action buttons on the right; the bottom tabs become a side rail. The fixed-size blocks (94px wallet, 46px chip bar, 49px button row) carry over. Most work, and it also fixes the claude.ai copy.
4. **Rotate-your-phone overlay** for landscape phones only. iPhone Safari ignores the manifest's portrait setting, so the app can't lock rotation itself.
5. **Desktop extras** with 1 or 3: keyboard shortcuts (H, S, D, P, Space to spin), hover states, and the strategy chart left open beside the table.

These combine, for example 3 for desktop and the claude.ai copy plus 4 for landscape phones.

## Open questions

- Which approach, or which combination.
- Whether the claude.ai copy is a target, or only GitHub Pages.
