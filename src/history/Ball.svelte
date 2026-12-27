<!-- The number a spin landed on, in its colour -->
<script lang="ts">
  import { ncls } from '../roulette/roulette.ts';
  let { n, big = false }: { n: number; big?: boolean } = $props();
</script>

<span class="hsn {ncls(n)}{big ? ' big' : ''}">{n}</span>
