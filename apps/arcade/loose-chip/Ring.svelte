<!-- The roulette wheel the chip loops, every pocket in its real place -->
<script lang="ts">
  import { isRed, WHEEL } from '@casino/rules';
  import { RING } from './run.ts';

  const R = RING;
  const step = (2 * Math.PI) / WHEEL.length;

  function at(turn: number, r: number) {
    return `${(Math.sin(turn) * r).toFixed(1)} ${(Math.cos(turn) * r).toFixed(1)}`;
  }

  function colour(n: number) {
    if (n === 0) return '#1d8a4b';
    return isRed(n) ? '#b8222d' : '#17171a';
  }

  /* zero is at the foot, where the chip comes in */
  const pockets = WHEEL.map((n, i) => {
    const a = (i - 0.5) * step;
    const b = (i + 0.5) * step;
    return {
      n,
      fill: colour(n),
      d: `M${at(a, R - 3)}L${at(b, R - 3)}L${at(b, R - 28)}L${at(a, R - 28)}Z`,
      where: `translate(${at(i * step, R - 16)}) rotate(${((-i * step * 180) / Math.PI).toFixed(1)})`,
    };
  });
</script>

<svg viewBox="{-R - 4} {-R - 4} {2 * R + 8} {2 * R + 8}" width={2 * R + 8} height={2 * R + 8} aria-hidden="true">
  {#each pockets as p (p.n)}
    <path d={p.d} fill={p.fill} stroke="#e0bf63" />
    <text transform={p.where} y="4" font-size="12" font-weight="800" fill="#fff" text-anchor="middle">{p.n}</text>
  {/each}
  <circle r={R} fill="none" stroke="#8a5a2b" stroke-width="7" />
  <circle r={R - 29} fill="none" stroke="#e0bf63" stroke-width="3" />
</svg>
