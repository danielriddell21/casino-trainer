<!-- The roulette table -->
<script lang="ts">
  import { parts } from '@casino/state';
  import { ChipPicker, Stats, TableButtons } from '@casino/ui';
  import Layout from './Layout.svelte';
  import Track from './Track.svelte';
  import { layout, ncls, table, tableNow, viewNow } from './roulette.ts';
  const on = $derived((table.now, tableNow()));
  const view = $derived((layout.now, viewNow()));
  const tip = $derived((parts.blackjack.tips.now, parts.blackjack.tipsNow('rl')));
</script>

<section id="s_rp" class="panel" hidden>
  <Stats of={on.stats} id="rst" />
  <div class="two">
    <div>
      <div class="laywrap">
        <div class="rhead">
          <div class="rstrip">
            <b id="rres" class="rball" style:background={on.last?.back}>{on.last ? on.last.n : '?'}</b>
            <div class="hist" id="rhist">
              {#each on.past as n}<span class={ncls(n)}>{n}</span>{:else}<small class="note" style="margin:0;font-size:11px">No spins yet</small>{/each}
            </div>
            <div class="rtog">
              <button data-k="rview" data-v="grid" id="rv_grid" aria-label="Table layout" aria-pressed={view.show === 'grid'}>▦</button>
              <button data-k="rview" data-v="track" id="rv_track" aria-label="Racetrack" aria-pressed={view.show === 'track'}>◯</button>
            </div>
          </div>
        </div>
        <Layout />
        <Track />
      </div>
      <div class="rbar">
        <span class="t">On table <b id="rtot">{on.total}</b><br />£2 a number · £10 outside</span>
        <div class={tip ? 'rchips tipon' : 'rchips'}>
          {#if tip}<parts.blackjack.TipCoins g="rl" {tip} />{/if}
          <ChipPicker of={[2, 5, 10, 25, 100].map(v => ({ v, on: on.chip === v, off: on.shut || on.broke }))} k="rchip" look="rch" />
        </div>
      </div>
      <TableButtons undo={{ k: 'rundo', off: on.shut || !on.any }} clear={{ k: 'rclr', off: on.shut || !on.any }} go={on.go} id="rspin" size="16px" />
    </div>
  </div>
</section>
