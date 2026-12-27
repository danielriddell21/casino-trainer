<!-- The chips to bet with: the picked one is lit. `look` is a class of the table's own -->
<script lang="ts">
  interface Chip { v: number; on?: boolean; off?: boolean; title?: string }
  let { of, k, look = '', pressed = false }: { of: Chip[]; k: string; look?: string; pressed?: boolean } = $props();
</script>

{#each of as c}<button data-k={k} data-v={c.v} class="{look} c{c.v}{c.on ? ' on' : ''}" disabled={c.off} title={c.title} aria-pressed={pressed ? !!c.on : undefined}>£{c.v}</button>{/each}
