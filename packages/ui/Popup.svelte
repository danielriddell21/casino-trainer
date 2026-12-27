<!-- The usual popup: the floor manager says something, then whatever goes under it. Its mood is one of the nine in floor-managers.ts -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Manager from './Manager.svelte';
  let { title, center, mood = 'happy', id, say, children }: { title: string; center?: boolean; mood?: string; id?: string; say?: Snippet; children?: Snippet } = $props();
</script>

<div class="fmsay" {id}><Manager {mood} px={76} /><div class="fmb"><div class="xh" style={center ? 'text-align:center' : undefined}>{title}</div>{@render say?.()}</div></div>
{@render children?.()}
