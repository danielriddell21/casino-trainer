<!-- A coin won in Practice. Its colour is its value -->
<script lang="ts">
  import { pcls, plbl } from '@casino/state';
  let { amount }: { amount: number } = $props();
</script>

<span class="pcoin {pcls(amount)}"><b>{plbl(amount)}</b></span>
