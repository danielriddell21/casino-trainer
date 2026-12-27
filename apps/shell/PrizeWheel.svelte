<!-- A wheel of eight prizes. Spinning turns the svg, in events.ts -->
<script lang="ts">
  import { pTxt } from '@casino/state';
  let { prizes, fill = (_, i) => (i % 2 ? '#b3262c' : '#1b1b1b') }: { prizes: number[]; fill?: (prize: number, i: number) => string } = $props();
  const at = (r: number, deg: number) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)].map(n => n.toFixed(1));
</script>

<div class="mwh">
  <div class="mptr">▼</div>
  <svg viewBox="-100 -100 200 200" id="mwsv">
    {#each prizes as prize, i}
      {const [x, y] = $derived(at(66, i * 45 - 90))}
      <path d="M0 0 L{at(95, i * 45 - 112.5).join(' ')} A95 95 0 0 1 {at(95, i * 45 - 67.5).join(' ')}Z" fill={fill(prize, i)} stroke="#e0bf63" stroke-width="1.5" />
      <text {x} {y} fill="#fff" font-size="13" font-weight="800" text-anchor="middle" dominant-baseline="middle" transform="rotate({i * 45} {x} {y})">{pTxt(prize)}</text>
    {/each}
    <circle r="14" fill="#e0bf63" />
  </svg>
</div>
