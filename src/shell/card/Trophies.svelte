<!-- What career mode has brought, in career.ts's own words and pictures -->
<script lang="ts">
  import Head from './Head.svelte';
  import Pin from './Pin.svelte';
  let { on } = $props();
</script>

<Head small="Career mode" big={on.count} sub />
<div class="pa">{@html on.all}</div>
<div class="pb">
  <div class="pct"><Pin id="t{on.open}" on={on.pinned} />{@html on.about}</div>
  <div class="pcar">{@html on.card}</div>
</div>
