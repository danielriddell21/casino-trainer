<!-- Money won or lost, in its colour -->
<script lang="ts">
  import { netCls } from '../blackjack/blackjack.ts';
  import { hNet } from './history.ts';
  let { net }: { net: number } = $props();
</script>

<strong class={netCls(net)}>{hNet(net)}</strong>
