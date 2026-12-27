<!-- The roulette table -->
<script lang="ts">
  import Arrow from '../shared/ui/Arrow.svelte';
  import TipCoins from '../blackjack/TipCoins.svelte';
  import { tips, tipsNow } from '../blackjack/blackjack.ts';
  import Layout from './Layout.svelte';
  import Track from './Track.svelte';
  import { layout, ncls, table, tableNow, viewNow } from './roulette.ts';
  const on = $derived((table.now, tableNow())), view = $derived((layout.now, viewNow())), tip = $derived((tips.now, tipsNow('rl')));
</script>

<section id="s_rp" class="panel" hidden>
  <div class="sbar" id="rst">
    {#each on.stats as s}<div><b class={s.look}>{s.v}</b>{s.t}</div>{/each}
  </div>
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
          {#if tip}<TipCoins g="rl" {tip} />{/if}
          {#each [2, 5, 10, 25, 100] as v}<button class="rch c{v}{on.chip === v ? ' on' : ''}" data-k="rchip" data-v={v} disabled={on.shut || on.broke}>£{v}</button>{/each}
        </div>
      </div>
      <div class="row3" style="grid-template-columns:1fr 1fr 1.6fr">
        <button class="btn" data-k="rundo" disabled={on.shut || !on.any}>Undo</button>
        <button class="btn" data-k="rclr" disabled={on.shut || !on.any}>Clear</button>
        <button class={on.go.pri ? 'btn pri' : 'btn'} id="rspin" data-k={on.go.k} style="font-size:16px" disabled={on.go.off}>{on.go.t}{#if on.go.k === 'earn'}<Arrow />{/if}</button>
      </div>
    </div>
  </div>
</section>
