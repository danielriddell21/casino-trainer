<!-- The number a spin landed on, in its colour -->
<script lang="ts">
  import { parts } from '@casino/state';
  let { n, big = false }: { n: number; big?: boolean } = $props();
</script>

<span class="hsn {parts.roulette.ncls(n)}{big ? ' big' : ''}">{n}</span>
