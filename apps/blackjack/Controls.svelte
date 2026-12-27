<!-- Under the table: Hit, Stand, Double and Split while a hand is played, and the chips with Undo, Clear and Deal between hands -->
<script lang="ts">
  import { ChipPicker, TableButtons } from '@casino/ui';
  import TipCoins from './TipCoins.svelte';
  import { tips, tipsNow } from './blackjack.ts';
  let { bar } = $props();
  const tip = $derived((tips.now, tipsNow('bj')));
</script>

<div class="ctl" id="ctl">
  {#if bar.moves}
    <div class="acts2">
      {#each bar.moves as m}<button class={m.best ? 'btn best' : 'btn'} data-k="in" data-v={m.k} disabled={m.off}>{m.t}</button>{/each}
    </div>
  {:else}
    <div class="bchips" style="margin-top:0">
      <span class="note" style="margin:0">
        On table <b style="color:var(--ink);font-size:14px">{bar.total}</b><br /><span style="white-space:nowrap">£10 a hand · £5 side bets</span>
      </span>
      <div class="chips">
        <ChipPicker of={bar.chips} k="bchip" />
        {#if tip}<TipCoins g="bj" {tip} />{/if}
      </div>
    </div>
    <TableButtons undo={{ k: 'bundo', off: !bar.undo }} clear={{ k: 'clr', off: !bar.clear }} go={bar.go} style="margin-top:14px" />
  {/if}
</div>
