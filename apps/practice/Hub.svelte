<!-- Practice with nothing running: today, what to do next, and every unit, drill and challenge one tap away -->
<script lang="ts">
  import GoalRing from './GoalRing.svelte';
  let { of } = $props();
</script>

{#snippet little(ranks: string[])}{#each ranks as r, i}<span class="pkc{r === '?' ? ' bk' : i % 2 ? ' r' : ''}">{r === '?' ? '' : r}</span>{/each}{/snippet}

<div class="phg">
  <GoalRing of={of.goal} />
  <span class="gt">{#if of.wait}<button class="pcol" data-k="bank" aria-label="Collect your coins">Collect {of.wait}</button>{:else}today{/if}</span>
  <span class={of.streakOn ? 'dst1 on' : 'dst1'}>🔥 {of.streak}{of.streak === 1 ? ' day' : ' days'}</span>
  {#if of.times > 1}<span class="dmul">×{of.times}{of.timed ? ' ⏱' : ''}</span>{/if}
</div>
<button class="phero" data-k="prgo" data-v={of.hero.v}>
  <span class="fan">{#if of.hero.cards}{@render little(of.hero.cards)}{:else}<span class="ball rd">32</span>{/if}</span>
  <b>{of.hero.t}</b><small>{of.hero.s}</small><span class="go">{of.hero.go}</span>
</button>
<div class="phb lrn">
  <h3>Learn<button data-k="path">All units</button></h3>
  <button class="prw" data-k={of.learn.k} data-v={of.learn.v}>
    <span>{of.learn.t}<small>{of.learn.s}</small></span>
    <i class="pdots">{#each of.learn.dots as look}<i class={look}></i>{/each}</i>
  </button>
</div>
<div class="phb drl">
  <h3>Drill</h3>
  <div class={of.three ? 'ptg p3' : 'ptg'}>
    {#each of.drills as d (d.v)}
      <button class="ptl" data-k="prgo" data-v={d.v} disabled={d.off}>
        <span class="n">{#if d.cards}{@render little(d.cards)}{:else}{d.n}{/if}</span>{d.t}
      </button>
    {/each}
  </div>
</div>
<div class="phb chl">
  <h3>Challenge</h3>
  <div class="ptg two2">
    {#each of.challenges as c}
      <button class="prw" data-k="prgo" data-v={c.v}>
        <span>{c.t}<small>{c.s}</small></span>{#if c.best}<em>Best {c.best}</em>{/if}
      </button>
    {/each}
  </div>
</div>
<div class="phb aft">
  <button class="prw" data-k="after">
    <svg viewBox="0 0 24 26" aria-hidden="true"><path d="M3 25V5q0-4 4-4h10q4 0 4 4v20z" /><path class="s" d="M6 6h12v8H6z" /><path class="k" d="M3 18h18" /></svg>
    <span>After hours<small>{of.after.s}</small></span><em>{of.after.open ? 'Go in' : 'Closed'}</em>
  </button>
</div>
