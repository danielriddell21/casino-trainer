<!-- Money won or lost, in its colour -->
<script lang="ts">
  import { parts } from '@casino/state';
  import { hNet } from './history.ts';
  let { net }: { net: number } = $props();
</script>

<strong class={parts.blackjack.netCls(net)}>{hNet(net)}</strong>
