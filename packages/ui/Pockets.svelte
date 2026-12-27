<!-- The 37 pockets of a roulette wheel, for a drawing with its middle at 0 0. The numbers go in when `text` says how far out and how big -->
<script lang="ts">
  import { WHEEL, isRed } from '@casino/rules';
  let { inner, outer, line, width, text }: { inner: number; outer: number; line: string; width: number; text?: { at: number; size: number } } = $props();
  const STEP = 360 / 37;
  const at = (deg: number, r: number, places = 2) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r].map(n => n.toFixed(places)).join(' ');
  function colour(n: number) {
    if (n === 0) return '#1f8a4c';
    return isRed(n) ? '#c3262e' : '#161616';
  }
  const pockets = $derived(WHEEL.map((n, i) => {
    const mid = i * STEP - 90, from = mid - STEP / 2, to = mid + STEP / 2, [x, y] = at(mid, text?.at ?? 0, 1).split(' ');
    return { n, mid, x, y, d: `M${at(from, inner)} L${at(from, outer)} A${outer} ${outer} 0 0 1 ${at(to, outer)} L${at(to, inner)} A${inner} ${inner} 0 0 0 ${at(from, inner)}Z` };
  }));
</script>

{#each pockets as p}
  <path d={p.d} fill={colour(p.n)} stroke={line} stroke-width={width} />
  {#if text}
    <text x={p.x} y={p.y} fill="#fff" font-size={text.size} font-weight="700" text-anchor="middle" dominant-baseline="central" transform="rotate({p.mid + 90} {p.x} {p.y})">{p.n}</text>
  {/if}
{/each}
