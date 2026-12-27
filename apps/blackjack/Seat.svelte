<!-- One of the four seats across the table: whoever sits there with their hands and the chips behind them, or a free seat -->
<script lang="ts">
  import { Cards, Stack } from '@casino/ui';
  let { seat } = $props();
</script>

{#snippet behind()}
  {#if seat.behind.length}<Stack list={seat.behind} size={22} />{/if}
  {#each seat.side as s}
    <span class="bss{s.won ? ` ${s.won.c}` : ''}">{#if s.won}<i>{s.won.t}</i>{/if}<Stack list={s.list} size={16} /></span>
  {/each}
{/snippet}

{#if !seat.name}
  {#if seat.open}
    <button class="seat free" data-k="seatadd" data-v={seat.at} aria-label="Add a player to seat {seat.at + 1}"><i>+</i></button>
  {:else}
    <div class="seat free"><i></i></div>
  {/if}
{:else}
  <div
    class={seat.active ? 'seat on' : 'seat'} data-k="seatv" data-v={seat.name}
    style:border-color={seat.backed ? 'var(--gold)' : undefined} style:cursor="pointer"
  >
    {#if seat.chips && !seat.betting}<span class="sbst {seat.left ? 'l' : 'r'}">{@render behind()}</span>{/if}
    {#if seat.says}<span class="lbl">{seat.says}</span>{/if}
    <div class="nm">{seat.name}</div>
    <div class={seat.low ? 'ty b' : 'ty'}>{seat.low ? '£10 behind at least' : seat.type}</div>
    {#if seat.betting}
      <div class={seat.chips ? 'bhs has' : 'bhs'}>
        {#if seat.behind.length}<Stack list={seat.behind} size={26} />{:else}{seat.sum ? `£${seat.sum}` : 'Behind'}{/if}
      </div>
    {:else if seat.hands.length > 1}
      <div class="hw hws">
        {#each seat.hands as h}
          <div class="mh">
            <div class="cards" style="--cw:15px"><Cards of={h.cards} bare /></div>
            <div class="mt">{h.short}{#if h.res}{' '}<b class={h.look}>{h.res === 'Blackjack' ? 'BJ' : h.res.charAt(0)}</b>{/if}</div>
          </div>
        {/each}
      </div>
    {:else}
      <div class="hw">
        {#each seat.hands as h}
          <div><Cards of={h.cards} /><div class="ty">{h.total}{#if h.res}{' · '}<b class={h.look}>{h.res}</b>{/if}</div></div>
        {/each}
      </div>
    {/if}
  </div>
{/if}
