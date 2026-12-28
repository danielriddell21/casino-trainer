<!-- The debug screen, in place of the Settings list. What it says, and how it opens, is in probe.svelte.ts. Its buttons are in ProbeFoot.svelte -->
<script lang="ts">
  import { BUILD, soundBeeps } from '@casino/state';
  import ProbeRow from './ProbeRow.svelte';
  import { probe, probeBeep, probeVerdict } from './probe.svelte.ts';
  let open = $state('');
  const tap = (name: string) => { open = open === name ? '' : name; };
  const verdict = $derived(probeVerdict());
</script>

<div class="phead" role="status">
  <b class={{ bad: verdict.includes(' problem'), ok: verdict === 'No problems' }}>{verdict}</b>
  {#if probe.at}<span>Checked at {probe.at.slice(16)}<i>, build {BUILD}</i></span>{/if}
</div>
<div class="plist">
  {#each probe.areas as area (area.name)}
    <ProbeRow name={area.name} state={area.state} line={area.line} open={open === area.name} tap={() => tap(area.name)}>
      {#each area.facts as [name, said], i (i)}<p><span>{name}</span><b>{said}</b></p>{/each}
      {#if area.name === 'Sound'}
        {#each soundBeeps as beep (beep.name)}<button class="btn" onclick={() => probeBeep(beep)}>{beep.name}. {beep.about}</button>{/each}
      {/if}
    </ProbeRow>
  {/each}
  {#if probe.at}
    <ProbeRow name="Log" state="" line="The last 100 things the app did" open={open === 'Log'} tap={() => tap('Log')}>
      {#each probe.log as line, i (i)}<p class="plog">{line}</p>{/each}
    </ProbeRow>
  {/if}
</div>
