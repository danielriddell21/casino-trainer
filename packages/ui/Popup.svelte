<!-- The usual popup: the floor manager says something, then whatever goes under it -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Says from './Says.svelte';
  let { title, center, mood, id, say, children }: { title: string; center?: boolean; mood?: string; id?: string; say?: Snippet; children?: Snippet } = $props();
</script>

<Says {mood} {id}><div class="xh" style={center ? 'text-align:center' : undefined}>{title}</div>{@render say?.()}</Says>
{@render children?.()}
