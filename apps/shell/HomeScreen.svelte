<!-- Asks a player in a browser tab to put the app on their Home Screen, and helps them take their progress along. When it comes is in home-screen.ts -->
<script module lang="ts">
  /* how copying their progress from here went */
  export const home = $state({ copied: false, failed: false });
</script>

<script lang="ts">
  import { Buttons, Popup } from '@casino/ui';
</script>

<Popup title="Keep your game safe">
  {#snippet say()}<p>Safari can clear your game if you stay away for a week. On your Home Screen, it stays put.</p>{/snippet}
  <ol class="hsl">
    <li>Copy your progress with the button below.</li>
    <li>In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.</li>
    <li>Open the app from there, skip the tour, then go to <b>Settings → You</b> and tap <b>Paste</b>.</li>
  </ol>
  <p class="note" role="alert" style="margin:0 0 14px" hidden={!home.failed}>I couldn't copy it. Tap Not now, then find Move my progress in Settings → You.</p>
  <Buttons of={[{ t: home.copied ? 'Done' : 'Not now', k: 'xclose' }, { t: home.copied ? 'Copied ✓' : 'Copy progress', k: 'homecopy', pri: true }]} />
</Popup>
