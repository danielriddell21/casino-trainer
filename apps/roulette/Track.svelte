<!-- The racetrack: the numbers in wheel order for neighbours bets, with the called bets in the middle -->
<script lang="ts">
  import { layout, table, tableNow, track, viewNow } from './roulette.ts';
  const { w, h, r, numbers, sections } = track;
  const view = $derived((layout.now, viewNow()));
  const on = $derived((table.now, tableNow()));
</script>

<div class="track" id="track" hidden={view.show !== 'track'} style:min-height={view.height}>
  <svg id="tsvg" viewBox="0 0 {w} {h}">
    <rect x="2" y="2" width={w - 4} height={h - 4} rx={r + 2} fill="#0b3322" stroke="#d9b75f" stroke-width="1.5" />
    {#each numbers as p}
      {const covered = $derived(on.covered.includes(p.n))}
      <g data-k="rt" data-v="nb:{p.n}">
        <circle
          cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="10.6"
          fill={p.fill} stroke={covered ? '#e0bf63' : 'rgba(255,255,255,.5)'} stroke-width={covered ? 3 : 1} id="tn{p.n}"
        />
        <text
          x={p.x.toFixed(1)} y={p.y.toFixed(1)} fill="#fff" font-size="9.5" font-weight="800"
          text-anchor="middle" dominant-baseline="central" pointer-events="none">{p.n}</text>
      </g>
    {/each}
    {#each sections as s}
      <g data-k="rt" data-v="cb:{s.k}">
        <rect
          x={(s.x + 3).toFixed(1)} y={h / 2 - 34} width={(s.w - 6).toFixed(1)} height="68" rx="10"
          fill="rgba(0,0,0,.3)" stroke="rgba(255,255,255,.35)" id="tc{s.k}"
        />
        <text
          x={(s.x + s.w / 2).toFixed(1)} y={h / 2 - 5} fill="#f4efe1" font-size="12.5" font-weight="800"
          text-anchor="middle" pointer-events="none">{s.name}</text>
        <text x={(s.x + s.w / 2).toFixed(1)} y={h / 2 + 13} fill="#b5c2b3" font-size="10" text-anchor="middle" pointer-events="none">{s.chips} chips</text>
      </g>
    {/each}
    <g id="tbots" pointer-events="none">
      {#each numbers as p}
        {const looks = $derived(on.others[`n${p.n}`])}
        {#if looks}
          <foreignObject x={p.x - 14} y={p.y + 3} width="28" height="9">
            <div class="rbs">{#each looks as look}<i class="rbd" style={look}></i>{/each}</div>
          </foreignObject>
        {/if}
      {/each}
    </g>
    <g id="tchips" pointer-events="none">
      {#each on.track as c}
        <circle
          cx={c.x.toFixed(1)} cy={c.y.toFixed(1)} r={c.r} fill={c.look.f}
          stroke={c.look.b} stroke-width="1.6" stroke-dasharray={c.dash} stroke-linecap={c.dots ? 'round' : undefined}
        />
        <text
          x={c.x.toFixed(1)} y={c.y.toFixed(1)} fill={c.look.t} font-size={c.size.toFixed(1)} font-weight="800"
          text-anchor="middle" dominant-baseline="central">£{c.a}</text>
      {/each}
    </g>
  </svg>
  <p class="note" style="margin:4px 2px 0">
    Tap a number for a <b>neighbours</b> bet (it plus 2 either side = 5 chips). Tap a section for a call bet. Your chip size is used per chip.
  </p>
</div>
