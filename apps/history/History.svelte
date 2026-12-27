<!-- The History tab: Rounds (a week at a time) and Over time. A tapped round opens on a sheet over it. The figures come from history.ts -->
<script lang="ts">
  import { app } from '@casino/state';
  import { Pills } from '@casino/ui';
  import OverTime from './OverTime.svelte';
  import Round from './Round.svelte';
  import Rounds from './Rounds.svelte';
  import { screen } from './history.ts';
  const page = $derived(screen.now ? app.HSEC : '');
</script>

<div id="hist" hidden>
  <div id="histin">
    <Pills of={[['rounds', 'Rounds'], ['time', 'Over time']]} value={page} k="hsec" box="hsec" />
    <div class="spbody" id="histbody">
      {#if page === 'time'}
        <OverTime />
      {:else if page}
        <Rounds />
      {/if}
    </div>
  </div>
</div>
<Round />
