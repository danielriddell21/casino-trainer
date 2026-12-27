<!-- A week of rounds: the strip of days, then the sessions played -->
<script lang="ts">
  import Net from './Net.svelte';
  import Session from './Session.svelte';
  import { hTurned, screen, sessions, weekBar, weeks } from './history.ts';
  const bar = $derived((screen.now, weekBar())), strip = $derived((screen.now, weeks())), shown = $derived((screen.now, sessions()));
</script>

{#snippet arrow(by: number, name: string, sign: string, off: boolean)}
  <button class="btn" data-k="hwk" data-v={by} aria-label="{name} week" disabled={off}>{sign}</button>
{/snippet}

<div class="hstk">
  <div class="grp hscard">
    <div class="hsh" id="hwkh">
      {@render arrow(-1, 'Earlier', '‹', bar.first)}
      <div><b>{bar.title}</b><small>{bar.count}</small></div>
      {#if bar.played}<Net net={bar.net} />{:else}<strong>–</strong>{/if}
      {@render arrow(1, 'Later', '›', bar.last)}
    </div>
    <div class="hwks" id="hwks" onscroll={hTurned}>
      {#each strip as week}
        <div>
          {#each week as day (day.d)}
            <button data-k="hday" data-v={day.d} aria-label={day.name} class={day.on ? 'on' : undefined} disabled={day.none}>
              {day.wd}<b>{day.n}</b><span>{#if day.dot}<i class={day.dot}></i>{/if}{#if day.practised}<i class="p"></i>{/if}</span>
            </button>
          {/each}
        </div>
      {/each}
    </div>
  </div>
</div>
<div id="hlist">
  {#each shown.list as session (session.id)}
    <Session {session} />
  {/each}
  {#if shown.none?.played}
    <p class="note" style="text-align:center;margin:24px 0">Nothing played this week.</p>
  {:else if shown.none}
    <p class="hnt"><b>{shown.none.from}</b>{shown.none.why}</p>
    <!-- empty outlines, so it can't be read as an even week -->
    {#each [1, 2, 3] as _}
      <section class="hno" aria-hidden="true"><span><i></i><i></i></span><svg viewBox="0 0 76 30"><path d="M2 15H74" /></svg><i></i></section>
    {/each}
  {/if}
</div>
