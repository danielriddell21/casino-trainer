<!-- Your place at the table: four bet spots before the deal, then your hand on its bet, or several hands once you have split -->
<script lang="ts">
  import { Cards, Stack } from '@casino/ui';
  import type { BetSpot, HandView } from './blackjack.ts';
  let { you } = $props();
</script>

{#snippet spot(s: BetSpot)}
  <div class="spot {s.look}" data-k="spot" data-v={s.k}>
    <span class="sl">{s.t}</span><Stack list={s.list} size={s.look === 'sm' ? 30 : 38} />
  </div>
{/snippet}

{#snippet hand(h: HandView)}
  <Cards of={h.cards} /><span class="tot" style:visibility={h.cards.length ? undefined : 'hidden'}>{h.total || '-'}</span>
{/snippet}

{#snippet result(h: HandView)}
  {#if h.res}<span class="res {h.look}">{h.res}{h.won ? ` ${h.won}` : ''}</span>{/if}
{/snippet}

<!-- fitMine() shrinks the hands to fit, so each hand's own style is left to it -->
<div class={['mine', you.active && 'on']} id="mine" data-lab={you.label}>
  {#if you.spots}
    <div class="spots">
      <div class="srow">{#each you.spots.slice(0, 3) as s}{@render spot(s)}{/each}</div>
      {@render spot(you.spots[3])}
    </div>
  {:else if you.sits}
    <div class="hand"><div class="note" style="margin:0">{you.sits}</div></div>
  {:else if you.hands.length === 1}
    {const h = $derived(you.hands[0])}
    <div class="spots">
      <div class="srow pc">{@render hand(h)}</div>
      <div class="spot mn pl" {...you.done ? { 'data-k': 'spot', 'data-v': 'main', role: 'button', tabindex: 0 } : {}}>
        <span class="sl">Bet</span>{@render result(h)}{#if !you.swept}<Stack list={h.chips} size={38} />{/if}
      </div>
    </div>
  {:else}
    {#each you.hands as h}
      <div class={h.active ? 'hand on' : 'hand'} style:--cw="{you.width}px">
        {@render hand(h)}<div class="hchip"><Stack list={h.chips} size={38} />{@render result(h)}</div>
      </div>
    {/each}
  {/if}
</div>
