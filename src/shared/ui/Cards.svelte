<!-- The cards of one hand. `bare` leaves out the box around them, for a hand that brings its own -->
<script lang="ts">
  import Card from './Card.svelte';
  let { of, id, bare }: { of: any[]; id?: string; bare?: boolean } = $props();
</script>

{#snippet all()}{#each of as face (face.card)}<Card {face} />{/each}{/snippet}

{#if bare}{@render all()}{:else}<div class="cards" {id}>{@render all()}</div>{/if}
