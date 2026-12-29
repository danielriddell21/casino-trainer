<!-- After hours: the machines side by side with one in front, or the game being played on it -->
<script lang="ts">
  import { gbp, parts, walFmt } from '@casino/state';
  import { Buttons } from '@casino/ui';
  import Cabinet from './Cabinet.svelte';
  import { ears } from './input.ts';
  import { free, walk } from './room.ts';
  import { room } from './standing.svelte.ts';

  const m = $derived(room.machines[room.at]);
  const run = $derived(room.run);
  const best = $derived(m && (room.pot, parts.practice.ARC.best[`${m.id}.${room.g}`]));
  const listen = (floor: HTMLElement) => ears(floor, free, (way, key) => {
    /* a finger pulls the next machine in, an arrow goes to it */
    if (way === (key ? 'right' : 'left')) walk(1);
    if (way === (key ? 'left' : 'right')) walk(-1);
  });
</script>

{#snippet side(at: number, look: string)}
  {const next = $derived(room.machines[at])}
  <div class="arside {look}">{#if next?.open}<Cabinet name={next.name} colour={next.colour} open><next.Attract still g={room.g} /></Cabinet>{:else}<Cabinet />{/if}</div>
{/snippet}

<div id="arcade" class={{ still: room.still, stop: run?.paused }} role="dialog" aria-modal="true" aria-label="After hours" hidden={!room.open}>
  {#if room.open && m}
    <div class="arbar">
      <button class="arx" data-k="arcx" aria-label={run ? `Pause ${m.name}` : 'Leave After hours'}>{run ? '❚❚' : '✕'}</button>
      <b class="arttl">{run ? run.score.toLocaleString('en-GB') : 'After hours'}</b>
      <span class="arpot">{run ? `+${gbp(run.coins)}` : walFmt(room.pot)}</span>
    </div>
    {#if run}
      {#key run}<div class="argame"><m.Game {run} /></div>{/key}
    {:else}
      <div class="arfloor" {@attach listen}>
        <div class="arlamp"></div>
        {@render side(room.at - 1, 'l')}{@render side(room.at + 1, 'r')}
        {#key room.at}
          <div class="arfront"><Cabinet name={m.name} colour={m.colour} open={m.open}><m.Attract still={room.still} g={room.g} /></Cabinet></div>
        {/key}
        {#if room.at}<button class="argo l" data-k="arcwalk" data-v="-1" aria-label="The machine before">‹</button>{/if}
        {#if room.at < room.machines.length - 1}<button class="argo r" data-k="arcwalk" data-v="1" aria-label="The next machine">›</button>{/if}
      </div>
      <div class="arfoot" aria-live="polite">
        {#if room.machines.length > 1}<div class="ardots" aria-hidden="true">{#each room.machines as _, i}<i class={i === room.at ? 'on' : undefined}></i>{/each}</div>{/if}
        <div class="arseg" role="group" aria-label="Game">
          {#each [['bj', '♠ Blackjack'], ['rl', '◎ Roulette']] as [g, t]}
            <button data-k="arcg" data-v={g} class={room.g === g ? 'on' : undefined} aria-pressed={room.g === g}>{t}</button>
          {/each}
        </div>
        {#if m.open}
          <div class="arsay"><b>{m.name}</b><small>{best ? `Best ${best.toLocaleString('en-GB')}` : 'No score yet'}</small></div>
          <Buttons of={[{ t: 'Play', k: 'arcgo', pri: true }]} />
        {:else}
          <div class="arsay"><b>“{m.clue}”</b><small>{m.need}</small><em>{m.done} of {m.of}</em><i><i style="width:{(m.done / m.of) * 100}%"></i></i></div>
          <Buttons of={[{ t: m.goText, k: 'arcpractise', v: m.go, pri: true }]} />
        {/if}
      </div>
    {/if}
  {/if}
</div>
