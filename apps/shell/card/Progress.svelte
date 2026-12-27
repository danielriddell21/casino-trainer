<!-- A thin bar: how far a badge is -->
<script lang="ts">
  let { part }: { part: number } = $props();
</script>

<div class="pcbar"><i style="width:{Math.round(Math.min(1, part) * 100)}%"></i></div>
