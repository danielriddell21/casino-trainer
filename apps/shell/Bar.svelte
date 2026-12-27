<!-- The bottom bar. The chip rolls over the open page's button; nav.ts moves it, and the buttons under it -->
<script lang="ts">
  import { Icon } from '@casino/ui';
  import { NAV, bar } from './nav.ts';
  const game = $derived((bar.now, NAV.g));
</script>

{#snippet tab(v: string, name: string, of: string)}<button id="v_{v}" role="tab" data-k="view" data-v={v}><i><Icon {of} /></i>{name}</button>{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<nav class="nav" role="tablist">
  <div>
    {@render tab('play', 'Play', game)}{@render tab('prac', 'Practice', 'prac')}{@render tab('hist', 'History', 'hist')}
    <span id="cbar" aria-hidden="true">
      <span id="cchip"><span id="cedge"></span><Icon of={game} /><Icon of="prac" /><Icon of="hist" /></span>
      <b>Play</b><b>Practice</b><b>History</b>
    </span>
  </div>
</nav>
