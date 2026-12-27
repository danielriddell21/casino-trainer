<!-- Under the table: Hit, Stand, Double and Split while a hand is played, and the chips with Undo, Clear and Deal between hands -->
<script lang="ts">
  import Arrow from '../shared/ui/Arrow.svelte';
  import TipCoins from './TipCoins.svelte';
  import { tips, tipsNow } from './blackjack.ts';
  let { bar } = $props();
  const tip = $derived((tips.now, tipsNow('bj')));
</script>

<div class="ctl" id="ctl">
  {#if bar.moves}
    <div class="acts2">{#each bar.moves as m}<button class={m.best ? 'btn best' : 'btn'} data-k="in" data-v={m.k} disabled={m.off}>{m.t}</button>{/each}</div>
  {:else}
    <div class="bchips" style="margin-top:0">
      <span class="note" style="margin:0">On table <b style="color:var(--ink);font-size:14px">{bar.total}</b><br /><span style="white-space:nowrap">£10 a hand · £5 side bets</span></span>
      <div class="chips">
        {#each bar.chips as c}<button data-k="bchip" data-v={c.v} class={c.on ? `c${c.v} on` : `c${c.v}`} disabled={c.off} title={c.v === 2 ? 'Not used at this table (£10 minimum)' : undefined}>£{c.v}</button>{/each}
        {#if tip}<TipCoins g="bj" {tip} />{/if}
      </div>
    </div>
    <div class="row3" style="grid-template-columns:1fr 1fr 1.6fr;margin-top:14px">
      <button class="btn" data-k="bundo" disabled={!bar.undo}>Undo</button>
      <button class="btn" data-k="clr" disabled={!bar.clear}>Clear</button>
      <button class={bar.go.pri ? 'btn pri' : 'btn'} data-k={bar.go.k} disabled={bar.go.off}>{bar.go.t}{#if bar.go.k === 'earn'}<Arrow />{/if}</button>
    </div>
  {/if}
</div>
