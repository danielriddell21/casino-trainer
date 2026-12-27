<!-- Under a table between rounds: Undo, Clear, and the big button that deals, spins or moves on -->
<script lang="ts">
  import Arrow from './Arrow.svelte';
  interface Go { t: string; k: string; pri?: boolean; off?: boolean }
  interface Back { k: string; off: boolean }
  let { undo, clear, go, id, style = '', size }: { undo: Back; clear: Back; go: Go; id?: string; style?: string; size?: string } = $props();
</script>

<div class="row3" style="grid-template-columns:1fr 1fr 1.6fr;{style}">
  <button class="btn" data-k={undo.k} disabled={undo.off}>Undo</button>
  <button class="btn" data-k={clear.k} disabled={clear.off}>Clear</button>
  <button class={go.pri ? 'btn pri' : 'btn'} {id} data-k={go.k} style:font-size={size} disabled={go.off}>{go.t}{#if go.k === 'earn'}<Arrow />{/if}</button>
</div>
