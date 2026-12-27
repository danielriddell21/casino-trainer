<!-- A roulette wheel as the shop shows it: `wheel` and `ball` are item names from WHL and BLS in shop.ts -->
<script lang="ts">
  import { Pockets } from '@casino/ui';
  import { BLS, WHL, whDeco } from './shop.ts';
  let { wheel, ball, big = false }: { wheel: string; ball: string; big?: boolean } = $props();
  const [rim, band, cone, metal] = $derived(WHL[wheel] || WHL.wood);
</script>

<svg class="shw" viewBox="-100 -100 200 200" aria-hidden="true">
  <circle r="99" fill={rim} /><circle r="93" fill={band} /><circle r="80" fill={metal} />
  <Pockets inner={48} outer={78} line={metal} width={0.5} text={big ? { at: 71.5, size: 7 } : undefined} />
  <circle r="48" fill={band} /><circle r="34" fill={cone} stroke={metal} stroke-width="1.5" />
  <g transform="scale(.36)">{@html whDeco(wheel)}</g>
  <path d="M-24 0H24M0-24V24" stroke={metal} stroke-width="5" stroke-linecap="round" /><circle r="9" fill={metal} />
  <circle cx="-26" cy="-50" r={big ? 5 : 8} fill={BLS[ball][1]} stroke={BLS[ball][3]} />
</svg>
