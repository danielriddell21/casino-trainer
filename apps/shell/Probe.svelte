<!-- The check page, in place of the Settings list. What it says, and how it opens, is in probe.svelte.ts -->
<script lang="ts">
  import { soundBeeps } from '@casino/state';
  import { probe, probeBeep, probeClose, probeRun } from './probe.svelte.ts';
  let copied = $state(false);
  const copy = () => navigator.clipboard.writeText(probe.report).then(() => { copied = true; }, () => { /* no clipboard: the words can be selected */ });
</script>

<div class="probe">
  <div class="row2">
    <button class="btn" onclick={copy}>{copied ? 'Copied' : 'Copy'}</button>
    <button class="btn" onclick={probeRun}>Check again</button>
    <button class="btn" onclick={probeClose}>Close</button>
  </div>
  <div class="row2">
    {#each soundBeeps as beep (beep.name)}
      <button class="btn" onclick={() => probeBeep(beep)}>{beep.name}</button>
    {/each}
  </div>
  <pre>{probe.report}</pre>
</div>
