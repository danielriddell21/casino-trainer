<!-- The floor manager and his speech bubble. Its mood is one of the nine in floor-managers.ts -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Manager from './Manager.svelte';
  let { mood = 'happy', px = 76, id, children }: { mood?: string; px?: number; id?: string; children: Snippet } = $props();
</script>

<div class="fmsay" {id}><Manager {mood} {px} /><div class="fmb">{@render children()}</div></div>
