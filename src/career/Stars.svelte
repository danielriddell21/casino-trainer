<!-- How well it was played, out of three -->
<script lang="ts">
  let { n }: { n: number } = $props();
</script>

<span class="st" role="img" aria-label="{n} of 3 stars">{'★'.repeat(n)}<i>{'★'.repeat(3 - n)}</i></span>
