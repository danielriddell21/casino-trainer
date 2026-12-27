<!-- The odd pennies in the pot, next to the chips. Tapped, they tip the dealer -->
<script lang="ts">
  let { g, tip }: { g: 'bj' | 'rl'; tip: { pence: number; coins: number[] } } = $props();
</script>

<button class="tipk" data-k="tipk" data-v={g} data-a={tip.pence} title="Tip the dealer {tip.pence}p">
  {#each tip.coins as p}<i class="m{p}">{p}p</i>{/each}
</button>
