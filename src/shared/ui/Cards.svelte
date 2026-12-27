<!-- The cards of one hand -->
<script lang="ts">
  import Card from './Card.svelte';
  let { of, id }: { of: any[]; id?: string } = $props();
</script>

<div class="cards" {id}>{#each of as face (face.card)}<Card {face} />{/each}</div>
