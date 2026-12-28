# In-game messages

Shipped: v1.1.0.

Designs: [messages](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-messages).

Four types, defined in `docs/conventions/messages.md`: popups, tips, panels and toasts, plus the streak banner. Tips sit at the top inside the table with a gold label and hide on tap, when the next hand or spin starts, or after the Tips hide after time (Settings → Coach: 10s default, 5s, 2s or Never; v1.5.3). Panels sit at the bottom with two buttons, the recommended one gold on the right.
- Popups and toasts are spoken by the equipped floor manager: a 76px figure beside a speech bubble holding the title and first line, with a gentle bob and a mood to match (happy, wow or sad) (v1.5.3).
- The floor manager now voices every type: tips lead with their face (mood from the result), panels and the reset confirm use the speech bubble, toasts and the streak-risk banner start with their face ("Psst… your 5-day streak ends at midnight") (v1.5.4).
- Popups work with a screen reader and a keyboard: they are read out as they open, Tab stays inside them, and closing one goes back to where you were. Results, tips and toasts are read out too (v2.4.2).
