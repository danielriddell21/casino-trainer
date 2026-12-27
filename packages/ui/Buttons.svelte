<!-- The buttons at the foot of a popup or a sheet: one fills the width, two sit side by side. `k` and `v` say what a tap does, `x` is Christmas's own `k` -->
<script module lang="ts">
  export interface Press { t: string; k?: string; x?: string; v?: string | number; pri?: boolean; danger?: boolean; off?: boolean; id?: string }
</script>

<script lang="ts">
  let { of, top, hidden }: { of: Press[]; top?: number; hidden?: boolean } = $props();
  const look = (b: Press) => ['btn', b.pri && 'pri', b.danger && 'danger'];
  const gap = $derived(top === undefined ? '' : `margin-top:${top}px`);
</script>

{#snippet button(b: Press, style?: string)}
  <button class={look(b)} id={b.id} data-k={b.k} data-x={b.x} data-v={b.v} {style} disabled={b.off} hidden={hidden && of.length === 1}>{b.t}</button>
{/snippet}

{#if of.length === 1}
  {@render button(of[0], `width:100%;${gap}`)}
{:else}
  <div class="row2" style={gap || undefined} {hidden}>{#each of as b}{@render button(b)}{/each}</div>
{/if}
