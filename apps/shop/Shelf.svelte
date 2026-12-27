<!-- One shelf of the shop. It moves with a finger; a mouse gets an arrow at each end that has more past it -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { motionOff } from '@casino/state';
  let { name, count, children }: { name: string; count: number; children: Snippet } = $props();
  let shelf: HTMLElement;
  let more = $state({ left: false, right: false });

  function look() {
    more = { left: shelf.scrollLeft > 2, right: shelf.scrollLeft + shelf.clientWidth < shelf.scrollWidth - 2 };
  }

  function watch(e: HTMLElement) {
    shelf = e;
    const sizes = new ResizeObserver(look);
    sizes.observe(e);
    return () => sizes.disconnect();
  }

  /* buying something can add to a shelf without changing its size */
  $effect(() => {
    if (count) look();
  });

  function move(way: number) {
    shelf.scrollBy({ left: way * shelf.clientWidth * 0.8, behavior: motionOff() ? 'instant' : 'smooth' });
  }
</script>

{#snippet arrow(way: number, on: boolean)}
  <button class={['shgo', { next: way > 0 }]} tabindex="-1" aria-hidden="true" hidden={!on} onclick={() => move(way)}>{way > 0 ? '›' : '‹'}</button>
{/snippet}

<div class="shf">
  <div class="shst" data-n={name} onscroll={look} {@attach watch}>{@render children()}</div>
  {@render arrow(-1, more.left)}
  {@render arrow(1, more.right)}
</div>
