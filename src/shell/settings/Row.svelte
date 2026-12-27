<!-- A row that shows its value. Tapped, it opens the choices under it -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Label from '../../shared/ui/Label.svelte';
  let { on, k, name, value, children }: { on: any; k: string; name: string; value: any; children: Snippet } = $props();
</script>

<div>
  <button class="srw" data-k="setrow" data-v={k} aria-expanded={on.open === k}><Label {name} /><span class="val">{value}</span></button>
  {#if on.open === k}{@render children()}{/if}
</div>
