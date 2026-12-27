<!-- A casino: its three missions, and the boss once they are done -->
<script lang="ts">
  import { gbp } from '@casino/state';
  import { Manager } from '@casino/ui';
  import Stars from './Stars.svelte';
  import { nextM, P } from './progress.ts';
  import { PRIZE, V } from './venues.ts';
  import { art } from './art.ts';
  let { i }: { i: number } = $props();
  const v = $derived(V[i]);
  const n = $derived(nextM(i));
  const met = $derived(P[i].slice(0, 3).every(Boolean));
</script>

{#snippet table(k: number, title: string, text: string)}
  {const got = $derived(P[i][k]), ok = $derived(k < 3 ? k <= n : met)}
  <button class={['ms', !got && k === n && 'next']} disabled={!ok} data-a="play" data-v="{i},{k}">
    <span>{title}<small>{text}</small></span>
    {#if got}<Stars n={got} /><em>Replay</em>{:else if ok}<em>Play</em>{:else}<em class="mut">Locked</em>{/if}
  </button>
{/snippet}

{@html art(i)}
<div class="sb">
  <div><h2>{v.n}</h2><p class="mut">{v.c} · {gbp(v.min)} min · start with {gbp(v.min * 20)}</p></div>
  {#each v.ms as m, k}{@render table(k, m[2], `Mission ${k + 1}`)}{/each}
  <div style="display:flex;gap:8px;align-items:center">
    <span class={met ? '' : 'sil'}><Manager mood="smug" px={58} who={v.boss[0]} /></span>
    <div style="flex:1">{@render table(3, met ? v.boss[1] : 'Who runs this place?', met ? `Win ${gbp(PRIZE[i])} and their rewards` : 'Finish all three missions to find out')}</div>
  </div>
  <button class="btn" data-a="shut">Back to map</button>
</div>
