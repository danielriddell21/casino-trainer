<!-- A few small cards in a row, such as a hand in a question. High is their height in pixels -->
<script lang="ts">
  import type { TableCard } from '@casino/state';
  let { cards, high = 48 }: { cards: TableCard[]; high?: number } = $props();
</script>

<span class="arcs" style="--h:{high}px">
  {#each cards as c}<i class={c.s === '♥' || c.s === '♦' ? 'r' : undefined}><b>{c.r}</b>{c.s}</i>{/each}
</span>
