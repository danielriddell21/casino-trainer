<!-- One row of the debug screen: an area with its tick or cross, and its details under it when tapped -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  let { name, state, line, open, tap, children }: { name: string; state: 'bad' | 'ok' | ''; line: string; open: boolean; tap: () => void; children: Snippet } = $props();
  const MARKS = { bad: ['Problem', 'M3 3L11 11M11 3L3 11'], ok: ['Fine', 'M2 7.5L5.5 11L12 3.5'], '': ['Only tells', 'M3 7L11 7'] };
</script>

<div class="prow {state}">
  <button aria-expanded={open} onclick={tap}>
    <svg class="pmark" role="img" aria-label={MARKS[state][0]} viewBox="0 0 14 14"><path d={MARKS[state][1]} /></svg>
    <span><b>{name}</b><small>{line}</small></span>
    <svg class="pturn" aria-hidden="true" viewBox="0 0 14 14"><path d="M3 5L7 9L11 5" /></svg>
  </button>
  {#if open}<div class="pmore">{@render children()}</div>{/if}
</div>
