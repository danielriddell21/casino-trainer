<!-- The four dealer shifts -->
<script lang="ts">
  import Stars from './Stars.svelte';
  import { SH } from './shift.ts';
  import { ST } from './progress.ts';
  import { art } from './art.ts';
  const next = ST.sh.findIndex(s => !s);
</script>

{@html art(6)}
<div class="sb">
  <div><h2>Behind the table</h2><p class="mut">The Lucky Comet, Las Vegas</p></div>
  {#each SH as shift, k}
    {const got = ST.sh[k], ok = got || k === next}
    <button class={['ms', k === next && 'next']} disabled={!ok} data-a="shift" data-v={k}>
      <span>{ok ? shift.n : '?'}<small>{ok ? shift.d : 'Pass the shift before'}</small></span>
      {#if got}<Stars n={got} /><em>Replay</em>{:else if ok}<em>Start</em>{:else}<em class="mut">Locked</em>{/if}
    </button>
  {/each}
  <div class="row"><button class="btn" data-a="tables">Play the tables</button><button class="btn" data-a="shut">Back to map</button></div>
</div>
