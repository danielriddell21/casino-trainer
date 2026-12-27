<!-- A hand. Cards that were already down don't move again -->
<script lang="ts">
  import { Cards } from '@casino/ui';
  let { cards, old = 0 }: { cards: { r: string; s: string }[]; old?: number } = $props();
  const hand = $derived(cards.map((c, i) => ({ card: i, lone: true, r: c.r === 'T' ? '10' : c.r, s: c.s, look: `card${'♥♦'.includes(c.s) ? ' red' : ''}${i < old ? ' old' : ''}` })));
</script>

<Cards of={hand} />
