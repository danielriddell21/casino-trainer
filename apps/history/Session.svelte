<!-- One session. Tapped, it opens to its best and worst round and every round in it -->
<script lang="ts">
  import { app, parts } from '@casino/state';
  import { Cards } from '@casino/ui';
  import Ball from './Ball.svelte';
  import Net from './Net.svelte';
  import { hNet, row, screen, tiles, trend, when } from './history.ts';
  import type { Session } from './history.ts';
  let { session }: { session: Session } = $props();
  const open = $derived((screen.now, app.HO === session.id)), head = $derived((screen.now, when(session))), line = $derived(trend(session.r));
  const rows = $derived(open ? (screen.now, session.r.map(row)) : []), best = $derived(open && (screen.now, tiles(session.r)));
</script>

<section class="grp hss">
  <button class="hst" data-k="hses" data-v={session.id} aria-expanded={open}>
    <span><b>{head.day}</b><small>{head.time}</small><small>{head.count}</small></span>
    <svg width="76" height="36" viewBox="0 0 76 36" aria-hidden="true" fill="none">
      <path d={line.even} stroke="#5d7565" stroke-dasharray="2 3" />
      <path d={line.path} stroke="var(--gold)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
    </svg>
    <Net net={head.net} /><i>›</i>
  </button>
  {#if best}
    <div class="hsk">
      <div><b class={parts.blackjack.netCls(best.best)}>{hNet(best.best)}</b><small>best round</small></div>
      <div><b class={parts.blackjack.netCls(best.worst)}>{hNet(best.worst)}</b><small>worst round</small></div>
      <div><b>{best.v}</b><small>{best.l}</small></div>
    </div>
    {#each rows as r}
      <button class="hsr" data-k="hrnd" data-v={r.i}>
        <span>{#if r.cards}<Cards of={r.cards} />{:else}<Ball n={r.n} />{/if}</span>
        <span><b>{r.head}</b>{#if r.bad}<em>{r.bad} mistake{r.bad > 1 ? 's' : ''}</em>{/if}<small>{r.sub}</small></span>
        <span><Net net={r.net} /><small>{r.time}</small></span>
      </button>
    {/each}
  {/if}
</section>
