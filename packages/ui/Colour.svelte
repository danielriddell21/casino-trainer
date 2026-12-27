<!-- A player's own £2 colour, as a dot -->
<script lang="ts">
  import { c2Look } from '@casino/state';
  let { of }: { of?: string } = $props();
</script>

<i class="c2dot" style={c2Look(of || '')}></i>
