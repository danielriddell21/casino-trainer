<!-- Over time: the last 30 days as charts, and the best and worst of them. Tapping one opens that day in Rounds -->
<script lang="ts">
  import { parts } from '@casino/state';
  import Chart from './Chart.svelte';
  import Net from './Net.svelte';
  import { hNet, overTime, screen } from './history.ts';
  const all = $derived((screen.now, overTime()));
</script>

<div class="grp hsc">
  <section>
    <h4>Net, last 30 days<b class={all.net === null ? '' : parts.blackjack.netCls(all.net)}>{all.net === null ? '–' : hNet(all.net)}</b></h4>
    <Chart of={all.bars} />
  </section>
  {#if all.avg}
    <section>
      <h4>{all.avg.h}<b>{all.avg.v}</b></h4>
      <Chart of={all.avg.line} />
      {#if all.avg.estimate}<p class="hok"><i></i>Estimate</p>{/if}
    </section>
  {/if}
</div>
<div class="hsx">
  {#each all.days as day}
    {#if day.d}
      <button data-k="hgo" data-v={day.d}><Net net={day.net} /><small>{day.t}</small></button>
    {:else}
      <button class="no" disabled><strong>–</strong><small>{day.t}</small></button>
    {/if}
  {/each}
</div>
