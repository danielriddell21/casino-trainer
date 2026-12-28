<!-- What career mode has brought: it draws its own words and pictures -->
<script lang="ts">
  import Head from './Head.svelte';
  import Pin from './Pin.svelte';
  let { on } = $props();
</script>

<Head small="Career mode" big={on.count} sub />
<div class="pa">{@render on.what({ part: 'all', ...on.props })}</div>
<div class="pb">
  <div class="pct">{#if on.got}<Pin id="t{on.open}" on={on.pinned} />{/if}{@render on.what({ part: 'about', ...on.props })}</div>
  <div class="pcar">{@render on.what({ part: 'open', ...on.props })}</div>
</div>
