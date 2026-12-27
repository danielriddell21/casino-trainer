<!-- The wheel that comes up when you spin. wheelGo() in roulette.ts turns it and runs the ball, frame by frame, on #wheel, #ball, #rhub and #wskip -->
<script lang="ts">
  import { WHEEL } from '@casino/rules';
  import { parts } from '@casino/state';
  import { rBg, wheel } from './roulette.ts';
  const [rim, band, cone, metal] = $derived((wheel.now, parts.shop.WHL[parts.shop.SHOP.eq.wheel] || parts.shop.WHL.wood));
  const deco = $derived((wheel.now, parts.shop.whDeco(parts.shop.SHOP.eq.wheel))), ball = $derived((wheel.now, parts.shop.SHOP.eq.ball));
  const at = (deg: number, r: number, places = 2) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r].map(n => n.toFixed(places));
  const STEP = 360 / 37;
  const POCKETS = WHEEL.map((n, i) => {
    const from = (i - 0.5) * STEP - 90, to = (i + 0.5) * STEP - 90, mid = i * STEP - 90;
    return {
      n, mid, text: at(mid, 118, 1), fill: n === 0 ? '#1f8a4c' : rBg(n) === '#b3262c' ? '#c3262e' : '#161616',
      d: `M${at(from, 94).join(' ')} L${at(from, 134).join(' ')} A134 134 0 0 1 ${at(to, 134).join(' ')} L${at(to, 94).join(' ')} A94 94 0 0 0 ${at(from, 94).join(' ')}Z`,
    };
  });
  const SPOKES = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [...at(k * 45, 46, 1), ...at(k * 45, 86, 1)]);
</script>

<div class="wov" id="wov" hidden>
  <div class="wb" id="wheelbox">
    <div class="ptr"></div>
    <div class="wclip">
      <svg id="wheel" viewBox="-150 -150 300 300">
        <circle r="149" fill={rim} /><circle r="140" fill={band} />
        {#each POCKETS as p}
          <path d={p.d} fill={p.fill} stroke={metal} stroke-width=".7" />
          <text x={p.text[0]} y={p.text[1]} fill="#fff" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="central" transform="rotate({p.mid + 90} {p.text[0]} {p.text[1]})">{p.n}</text>
        {/each}
        <circle r="93" fill={cone} stroke={metal} stroke-width="2" />
        {@html deco}
        {#each SPOKES as [x1, y1, x2, y2]}<line {x1} {y1} {x2} {y2} stroke={metal} stroke-width="3" stroke-linecap="round" />{/each}
      </svg>
    </div>
    <svg id="bsvg" viewBox="-150 -150 300 300" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1">
      <defs>
        <radialGradient id="bgr" cx="35%" cy="35%" r="70%">{#each parts.shop.blStop(ball) as [colour, stop]}<stop offset="{stop}%" stop-color={colour} />{/each}</radialGradient>
      </defs>
      <circle id="ball" cx="0" cy="-141" r="6.5" fill="url(#bgr)" stroke={(parts.shop.BLS[ball] || parts.shop.BLS.ivory)[3]} stroke-width=".7" />
    </svg>
    <div class="hub"><b id="rhub"></b></div>
  </div>
  <div class="note" id="wskip" style="text-align:center;color:#fff">Tap to skip</div>
</div>
