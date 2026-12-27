<!-- Hold a number and the inside bets open in a ring round your finger. Slide to one and let go -->
<script lang="ts">
  import { ring, ringNow } from './roulette.ts';
  const open = $derived((ring.now, ringNow()));
</script>

{#if open}
  <div class="rring" style="left:{open.x}px;top:{open.y}px">
    <b class="rrc">{open.n}</b>
    {#each open.bets as b}
      <span data-t={b.k} class={b.k === open.pick ? 'on' : undefined} style="left:{b.x * 64}px;top:{b.y * 58}px">{b.t}<small>{b.pays}</small></span>
    {/each}
  </div>
{/if}
