<!-- Cut the Deck playing by itself on its cabinet: a hand goes up, the blade goes through it, over and over -->
<script lang="ts">
  import Cards from '../Cards.svelte';
  let { still, g }: { still: boolean; g: string } = $props();
</script>

{#snippet what()}
  {#if g === 'bj'}
    <span class="cd-hand"><Cards cards={[{ r: '10', s: '♣' }, { r: '6', s: '♥' }]} high={59} /></span>
  {:else}
    <span class="cd-ball">17</span>
  {/if}
{/snippet}

<div class={['cd-show', still && 'cd-still']} aria-hidden="true">
  <div class="cd-fly">
    {#each ['cd-one', 'cd-two'] as side}
      <div class="cd-half"><div class={side}><div>{@render what()}</div></div></div>
    {/each}
  </div>
  <i class="cd-slash"></i>
</div>
