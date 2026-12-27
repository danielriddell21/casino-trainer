<!-- The betting layout, with everyone's chips on it. roulette.ts keeps the bets and works out what to draw -->
<script lang="ts">
  import { Stack } from '@casino/ui';
  import { cells, layout, table, tableNow, viewNow } from './roulette.ts';
  const grid = $derived((layout.now, cells()));
  const view = $derived((layout.now, viewNow()));
  const on = $derived((table.now, tableNow()));
</script>

<div class={grid.wide ? 'lay hz' : 'lay'} id="lay" hidden={view.show !== 'grid'}>
  {#each grid.cells as c ((grid.wide ? 'w' : '') + c.k)}
    <div class="cell {c.look}" data-k="rb" data-v={c.k} style="grid-column:{c.col};grid-row:{c.row}">
      {c.t}{#if c.under}<br />{c.under}{/if}
      {#if on.bets[c.k]}<span class="chw"><Stack list={on.bets[c.k]} size={22} /></span>{/if}
      {#if on.others[c.k]}<span class="rbs">{#each on.others[c.k] as look}<i class="rbd" style={look}></i>{/each}</span>{/if}
    </div>
  {/each}
  {#each on.between as b (b.k)}
    <span class="ch3s" style="left:{b.x}px;top:{b.y}px"><Stack list={b.list} size={20} /></span>
  {/each}
</div>
