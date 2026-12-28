<!-- A career table: a mission, or a boss who plays beside you. Laid out again on every draw, so each new card is dealt in -->
<script lang="ts">
  import { Manager } from '@casino/ui';
  import Cards from './Cards.svelte';
  import MiniCard from './MiniCard.svelte';
  import StrategyCard from './StrategyCard.svelte';
  import { felt, feltNow } from './table.ts';
  import { FDB, pat } from './art.ts';
</script>

{#snippet yours(on: NonNullable<ReturnType<typeof feltNow>>)}
  <b>You</b>
  <div class={['hs', on.hands.length > 1 && 'two']}>
    {#each on.hands as h}
      <div class={['hd', h.on && 'on']}><Cards cards={h.cards} old={h.old} /><span class="tot">{h.label}</span><span class="bet">{h.bet}</span></div>
    {:else}
      <div class="hd"><div class="cards"></div><span class="tot">Place your bet</span><span class="bet">{on.bet}</span></div>
    {/each}
  </div>
{/snippet}

{#key felt.now}
  {const on = feltNow()}
  {#if on}
    {const waiting = !on.dealer.cards.length}
    <div class={['th', on.card && 'carded']}>
      <button class="ico" data-a="leave" aria-label="Back to map">‹</button>
      <div><b>{on.venue}</b><span class="sm mut">{on.what}</span></div>
      {#if !on.boss}<span class="tst">{on.pot}</span>{/if}
    </div>
    {#if on.card}<button class={['scd', on.boss && 'top']} data-a="strategy" aria-label="Strategy card"><MiniCard /></button>{/if}
    {#if on.boss}
      <div class="vs">
        <div>{on.boss[1]}<strong>{on.him}</strong></div>
        <span class="tot" style="--n:{on.hand * 10}%">Hand {on.hand} of 10</span>
        <div>You<strong>{on.pot}</strong></div>
      </div>
    {:else if on.goal}
      <div class="goal"><span>{on.goal.text}</span><div class="bar"><i style="width:{on.goal.part}%"></i></div><span>{on.goal.far}</span></div>
    {/if}
    <div class="rail" style="--fa:{on.look.fa};--fb:{on.look.fb};--rail:{on.look.rail}">
      <div class="felt">
        {#if on.boss}<i aria-hidden="true" style="position:absolute;inset:0;z-index:-1;border-radius:inherit;background:{FDB[on.i]}"></i>{:else}{@html pat(on.i)}{/if}
        {#if on.boss && waiting}
          <div class="zone">
            <Manager mood="smug" px={on.small ? 86 : 150} who={on.boss[0]} />
            <span class="tot">{on.boss[1]}: {on.boss[2].toLowerCase()}</span>
          </div>
        {:else}
          <div class="zone"><Cards cards={on.dealer.cards} old={on.dealer.old} /><span class="tot">Dealer {on.dealer.label}</span></div>
          <div class="arc">{on.note || 'Blackjack pays 3 to 2 · Kinder cards'}</div>
        {/if}
        {#if on.boss}
          <div class="duel">
            <div class="seat">
              <b>{on.boss[1]}</b><Cards cards={on.rival.cards} old={on.rival.old} />
              <span class="tot">{on.rival.label}</span><span class="bet">{on.rival.bet}</span>
            </div>
            <div class={['seat', on.on && 'on']}>{@render yours(on)}</div>
          </div>
        {:else}
          <div class="zone">{@render yours(on)}</div>
        {/if}
        {#if on.msg}<div class="res">{on.msg}</div>{/if}
      </div>
    </div>
    {#if on.on}
      <div class="row four">
        {#each on.moves as m}<button class="btn" data-a="mv1" data-v={m.a} disabled={!m.ok}>{m.name}</button>{/each}
      </div>
    {:else}
      <div class="chips">
        {#each on.chips as c}
          <button data-a="chip" data-v={c.n} aria-pressed={c.on} disabled={c.off} style="background:{c.colour}">{c.text}</button>
        {/each}
      </div>
      <div class="row"><button class="btn pri" data-a="deal" disabled={on.wait}>Deal</button></div>
    {/if}
  {/if}
{/key}
<StrategyCard />
