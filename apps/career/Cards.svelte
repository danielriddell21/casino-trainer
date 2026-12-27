<!-- A hand. Cards that were already down don't move again -->
<script lang="ts">
  let { cards, old = 0 }: { cards: { r: string; s: string }[]; old?: number } = $props();
</script>

<div class="cards">{#each cards as c, i}<span class={['card', '♥♦'.includes(c.s) && 'r', i < old && 'old']}><b>{c.r === 'T' ? 10 : c.r}</b><i>{c.s}</i></span>{/each}</div>
