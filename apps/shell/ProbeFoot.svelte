<!-- The two buttons of the debug screen, in place of the strip under Settings -->
<script lang="ts">
  import { probe, probeRun, probeText } from './probe.svelte.ts';
  let copied = $state(false);
  const copy = () => navigator.clipboard.writeText(probeText()).then(() => { copied = true; }, () => { /* no clipboard: the words can be selected */ });
  const again = () => {
    copied = false;
    void probeRun();
  };
</script>

<div id="pfoot">
  <button class="btn gold" disabled={!probe.at} onclick={copy}>{copied ? 'Copied' : 'Copy report'}</button>
  <button class="btn" disabled={probe.busy} onclick={again}>Check again</button>
</div>
