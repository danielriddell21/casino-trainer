<!-- The Bet plan on the payouts card: what an evening would cost with this budget, and why doubling up fails -->
<script lang="ts">
  import { Pills } from '@casino/ui';
  import { plan, planNow } from './roulette.ts';
  const p = $derived((plan.now, planNow()));
</script>

{#if p}
  <b>Plan a session</b>
  {#each p.choices as c}
    <div class="lkl">{c.t}</div>
    <Pills of={c.of.map(([v, t]): [string, string] => [String(v), t])} value={String(c.on)} k="pln" id={c.k} style="margin-bottom:8px" />
  {/each}
  <div class="res" style="display:block;margin-top:6px;font-weight:400;color:var(--ink)">
    <b>{p.style}</b>: {p.bets} (£{p.stake} a spin){#if p.over}{' '}<b class="b">More than your whole budget.</b>{/if}
    <div class="rkv">{#each p.figures as [v, t]}<div><b>{v}</b>{t}</div>{/each}</div>
    <p class="note" style="margin:8px 0 0">
      Average cost is exact: 2.7% of everything you stake{p.halved ? ', halved on red because zero gives half back' : ''}. The rest comes from 3,000
      simulated sessions; the styles differ mostly in the swings.
    </p>
  </div>
  <b style="display:block;margin-top:16px">Why doubling up (Martingale) fails</b>
  <p class="note" style="margin:4px 0 8px">Start £10 on red, double after every loss, back to £10 after a win, £200 budget. 12 simulated nights of 40 spins:</p>
  <svg viewBox="0 0 300 90" class="msv">
    <line x1="0" x2="300" y1="45" y2="45" stroke="rgba(255,255,255,.25)" stroke-dasharray="3 3" />
    {#each p.nights as night}
      <polyline fill="none" stroke={night.lost ? '#ff8b82' : '#86e0ac'} stroke-width="1.4" opacity=".8" points={night.points} />
    {/each}
  </svg>
  <p class="note" style="margin:6px 0 0">
    {p.lost} of 12 ended below £200. With £200 you can only survive 4 losses in a row (£10+20+40+80 = £150). That happens about 7% of the time, and wipes
    out about 15 wins of £10.
  </p>
{/if}
