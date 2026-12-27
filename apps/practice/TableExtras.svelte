<!-- What lies over a practice table: coins to collect, the bar that runs down while you think, and the cover before the clock starts -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { coins, coinsNow, pcls, pTxt } from '@casino/state';
  import { cover, coverNow } from './practice.ts';
  const lying = $derived((coins.now, coinsNow()));
  const over = $derived((cover.now, coverNow()));
</script>

<div class="coinl">
  {#each lying as c (c.id)}
    <button
      class="pcoin {pcls(c.a)}{untrack(() => c.nw) ? ' nw' : ''}" data-k="coin" data-v={c.id}
      aria-label="Collect {pTxt(c.a)}" style="left:{c.x}%;top:{c.y}%"
    ><b>{pTxt(c.a)}</b></button>
  {/each}
</div>
<div class="ptbar"><i></i></div>
{#if over}
  <button class="ptgo" data-k="ptgo" hidden={!over.on}>
    <span class="tap">👆</span>
    <span class="t">{over.resume ? 'Resume' : "Tap when you're ready"}</span>
    <span class="s">The clock starts when you tap.</span>
  </button>
{/if}
