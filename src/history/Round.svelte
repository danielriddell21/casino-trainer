<!-- The sheet for one round: the hand or spin as it ended, then every move or bet and what it cost -->
<script lang="ts">
  import { netCls } from '../blackjack/blackjack.ts';
  import Cards from '../shared/ui/Cards.svelte';
  import Ball from './Ball.svelte';
  import Net from './Net.svelte';
  import { hNet, openHand, openRound, sheet, spin } from './history.ts';
  const shown = $derived((sheet.now, openRound()));
  const h = $derived(shown?.bj ? openHand(shown.r) : null), s = $derived(shown && !shown.bj ? spin(shown.r) : null);
</script>

{#snippet cards(of, who)}
  <Cards of={of.cards} /><span class="tot">{who} {of.t}</span>
{/snippet}

<div class="sheet" id="hround" hidden>
  <div class="sh">
    {#if shown}
      <div class="sgrab"></div>
      <div class="shh">
        <div>
          <b style="font-size:17px">{shown.head} <span class={netCls(shown.net)}>{hNet(shown.net)}</span></b>
          <div class="note" style="margin:0">{shown.when}</div>
        </div>
        <button class="gear" data-k="hrx" aria-label="Close">✕</button>
      </div>
    {/if}
    {#if h}
      <div class="tbl hsv{h.hands.length > 2 ? ' many' : ''}">
        <div>{@render cards(h.dealer, 'Dealer')}</div>
        <div class="hds">{#each h.hands as mine}<div>{@render cards(mine, 'You')}</div>{/each}</div>
      </div>
      {#if h.hands.length}
        <h3>Your moves</h3>
        {#each h.moves as m}
          <div class="hsm">
            {#if m.graded}<b class={m.ok ? 'g' : 'b'}>{m.ok ? '✓' : '✗'}</b>{/if}
            <b>{m.t}</b>
            {#if m.graded}<small>{m.why}</small>{/if}
          </div>
        {:else}
          <div class="note" style="margin:4px 0">No decisions this hand.</div>
        {/each}
        <div class="note" style="margin:4px 0 0">Bet {h.bets}</div>
      {/if}
      {#if h.side.length || h.insurance}
        <h3>Other bets</h3>
        {#each h.side as b}
          <div class="hsm"><b>{b.t}</b><strong class={b.c}>{b.v}</strong></div>
        {/each}
        {#if h.insurance}<div class="hsm"><b>Insurance</b><Net net={h.insurance} /></div>{/if}
      {/if}
    {:else if s}
      <div class="tbl hsv"><div><Ball n={s.n} big /></div></div>
      <h3>Your bets</h3>
      {#each s.bets as b}
        <div class="hsm"><b>{b.t}</b><span class="note" style="margin:0">{b.half ? 'half back' : ''}</span><Net net={b.net} /></div>
      {/each}
      <div class="note" style="margin:4px 0 0">House edge on these bets: about {s.edge}</div>
    {/if}
  </div>
</div>
