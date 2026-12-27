<!-- The strategy card: what one square or bet means, then the chart or the payouts, and the two switches for how much the coach says -->
<script lang="ts">
  import BetPlan from '../roulette/BetPlan.svelte';
  import { app } from '../shared/state.svelte.ts';
  import { csSlide } from '../shared/switch.ts';
  import { RBETS } from '../shared/swipes.ts';
  import { UPS, card, cardNow, chartNow } from './strategy-card.ts';
  const on = $derived((card.now, cardNow())), rows = $derived((card.now, chartNow()));
  const pick = $derived((card.now, { sec: app.CHSEC, col: app.CHCOL, page: app.RCSEC }));
  /* the picked square, or else your own hand, with its row and column */
  const isMe = d => !!on.me && d.v.indexOf(on.me) === 0, isSel = d => (on.sel ? d.v === on.sel : isMe(d));
  const column = $derived(rows.flatMap(r => r.cells.map((d, i) => (isSel(d) ? i : -1))).find(i => i >= 0));
  const colour = d => d.look + (isMe(d) ? ' me' : '') + (isSel(d) ? ' sel' : '');
  const head = (u, i) => [pick.col === u && 'hc', i === column && 'sel'].filter(Boolean).join(' ') || undefined;
</script>

{#snippet tab(k, v, t, open)}<button data-k={k} data-v={v} class={v === open ? 'on' : undefined}>{t}</button>{/snippet}

<!-- csDraw() slides these -->
{#snippet choice(k, of)}<div class="cs" {@attach csSlide}>{#each of as [v, t]}<button data-k={k} data-v={v}>{t}</button>{/each}</div>{/snippet}

<div id="csheet" class="hcard" role="dialog" aria-label="Strategy card">
  <div id="csbody" data-d={on.detail}>
    <h4>{on.tell.t}{#if on.tell.tag}<b class="t a{on.tell.look}">{on.tell.tag}</b>{/if}</h4>
    <p>{@html on.tell.html}</p>
  </div>
  <div id="csch" class="cspg" hidden={!on.bj}>
    <div class="pls" id="chsec">{@render tab('chsec', 'H', 'Hard', pick.sec)}{@render tab('chsec', 'S', 'Soft', pick.sec)}{@render tab('chsec', 'P', 'Pairs', pick.sec)}</div>
    <table class="ch" id="chart">
      <tbody>
        {#if rows.length}
          <tr><th class="rl"></th>{#each UPS as u, i}<th data-k="chcol" data-v={u} class={head(u, i)}>{u === 1 ? 'A' : u}</th>{/each}</tr>
          {#each rows as r}
            <tr><th class={r.cells.some(isSel) ? 'rl sel' : 'rl'}>{r.name}</th>{#each r.cells as d}<td data-k="chc" data-v={d.v} class={colour(d)} data-m={d.missed}>{d.t}</td>{/each}</tr>
          {/each}
        {/if}
      </tbody>
    </table>
  </div>
  <div id="cskey" hidden={!on.bj}>
    <div><span><i class="aH">H</i>Hit</span><span><i class="aS">S</i>Stand</span><span><i class="aP">Sp</i>Split</span><span><i class="aD">D</i>Double</span></div>
    <div><span><i class="aDs">Ds</i>Double or stand</span><span><i class="kw">2</i>Weak spot</span><span><i class="km"></i>Mastered</span></div>
  </div>
  <div id="cspay" class="cspg" hidden={on.bj}>
    <div class="pls" id="rcsec">{@render tab('rcsec', 'pay', 'Payouts', pick.page)}{@render tab('rcsec', 'plan', 'Bet plan', pick.page)}</div>
    <table id="rpay" style:visibility={pick.page === 'pay' ? undefined : 'hidden'}>
      <tbody>
        <tr><th>Bet</th><th>Pays</th><th>Numbers of 37</th></tr>
        {#each RBETS.slice(0, 10) as [k, name, of, pays]}<tr data-k="rlkp" data-v={k} class={on.sel === k ? 'sel' : undefined}><td>{name}</td><td>{pays} to 1</td><td>{of}</td></tr>{/each}
      </tbody>
    </table>
    <div class="csr lk" id="rplan" hidden={pick.page !== 'plan'}><BetPlan /></div>
  </div>
  <div id="csmode">
    <div class="csg">
      {@render choice('lvl', [['coach', 'Coach'], ['score', 'Score'], ['clean', 'Clean']])}
      {@render choice('det', [['short', 'Short'], ['why', 'Why'], ['maths', 'Maths']])}
    </div>
  </div>
  <div class="cpull"></div>
</div>
