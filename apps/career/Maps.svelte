<!-- The map on screen, and while it is swiped the one beside it. map.ts moves them -->
<script lang="ts">
  import MapView from './MapView.svelte';
  import { maps, sidesNow } from './map.ts';
  const sides = $derived((maps.now, sidesNow()));
</script>

{#each sides as side, i (side)}<div id={i ? undefined : 'mv'} class="mv"><MapView uk={side.uk} /></div>{/each}
