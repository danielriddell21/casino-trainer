<!-- A stack of chips, oldest at the bottom: the last six are drawn and the rest are counted. `list` is what each is worth, `size` its width -->
<script lang="ts">
  import { chipCls } from '@casino/state';
  let { list, size }: { list: number[]; size: number } = $props();
  const show = $derived(list.slice(-6)), more = $derived(list.length - show.length);
</script>

{#if list.length}
  <span class="stk" style="width:{size}px;height:{size + (show.length - 1) * 3}px">
    {#each show as v, i}
      <span
        class="chip {chipCls(v)}"
        style="width:{size}px;height:{size}px;bottom:{i * 3}px;font-size:{Math.round(size * 0.27)}px;border-width:{size < 26 ? 2 : 3}px"
      >{i === show.length - 1 ? `£${v}` : ''}</span>
    {/each}
    {#if more}<span class="stkm">+{more}</span>{/if}
  </span>
{/if}
