<!-- Right answers today, out of the goal set in Settings -->
<script lang="ts">
  let { of }: { of: { done: number; goal: number } } = $props();
</script>

<span class="dring" style="--p:{Math.min(1, of.done / of.goal)}"><i></i><b>{Math.min(of.done, of.goal)}/{of.goal}</b></span>
