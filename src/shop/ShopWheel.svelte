<!-- A roulette wheel as the shop shows it: `wheel` and `ball` are item names from WHL and BLS in shop.ts -->
<script module lang="ts">
  const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const STEP = (2 * Math.PI) / 37;
  const at = (r: number, a: number) => `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
  const POCKETS = ORDER.map((n, i) => {
    const from = (i - 0.5) * STEP, to = (i + 0.5) * STEP;
    return { n, d: `M${at(78, from)}A78 78 0 0 1 ${at(78, to)}L${at(48, to)}A48 48 0 0 0 ${at(48, from)}Z`, fill: !n ? '#1c8a4b' : i % 2 ? '#b3212d' : '#141414', turn: (i * 360) / 37 };
  });
</script>

<script lang="ts">
  import { BLS, WHL, whDeco } from './shop.ts';
  let { wheel, ball, big = false }: { wheel: string; ball: string; big?: boolean } = $props();
  const [rim, band, cone, metal] = $derived(WHL[wheel] || WHL.wood);
</script>

<svg class="shw" viewBox="-100 -100 200 200" aria-hidden="true">
  <circle r="99" fill={rim} /><circle r="93" fill={band} /><circle r="80" fill={metal} />
  {#each POCKETS as p}
    <path d={p.d} fill={p.fill} stroke={metal} stroke-width=".5" />
    {#if big}<text transform="rotate({p.turn}) translate(0 -69)" font-size="7" font-weight="700" fill="#fff" text-anchor="middle">{p.n}</text>{/if}
  {/each}
  <circle r="48" fill={band} /><circle r="34" fill={cone} stroke={metal} stroke-width="1.5" />
  <g transform="scale(.36)">{@html whDeco(wheel)}</g>
  <path d="M-24 0H24M0-24V24" stroke={metal} stroke-width="5" stroke-linecap="round" /><circle r="9" fill={metal} />
  <circle cx="-26" cy="-50" r={big ? 5 : 8} fill={BLS[ball][1]} stroke={BLS[ball][3]} />
</svg>
