<!-- The top of a practice page: the bar of the run, or the hub. Each game keeps its own, and only the one on screen is redrawn -->
<script lang="ts">
  import Hub from './Hub.svelte';
  import RunBar from './RunBar.svelte';
  import { NAV } from '../shell/nav.ts';
  import { head, topNow } from './practice.ts';
  let { g }: { g: 'bj' | 'rl' } = $props();
  let last: any = {};
  const shown = $derived.by(() => {
    if (head.now && NAV.g === g) last = { ...last, ...topNow() };
    return last;
  });
</script>

<div class="drow">{#if shown.run}<RunBar of={shown.run} />{/if}</div>
<div class="phub">{#if shown.hub}<Hub of={shown.hub} />{/if}</div>
