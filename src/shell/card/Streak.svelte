<!-- The streak: 30 stamps a card, then a new card -->
<script lang="ts">
  import Head from './Head.svelte';
  import Stamp from './Stamp.svelte';
  let { on } = $props();
</script>

<Head small="Your streak" big={on.streak} sub />
<div class="pa">
  <div class="stp pcg" style="--n:5">{#each on.days as day}<Stamp {day} big />{/each}</div>
</div>
<div class="pb">
  <div class="pct"><b>{on.name}</b><p>{on.about}</p></div>
</div>
