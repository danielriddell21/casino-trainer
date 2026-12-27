<!-- The scene that is open, and the sheet and the popup over it -->
<script lang="ts">
  import { stage, stageNow } from './stage.ts';
  const on = $derived((stage.now, stageNow()));
</script>

{#if on.scene}
  {#key on.scene}
    {const Scene = $derived(on.scene.what)}
    <section class="sc" id={on.scene.id}><Scene {...on.scene.props} /></section>
  {/key}
{/if}
{#if on.sheet}
  {#key on.sheet}
    {const Sheet = $derived(on.sheet.what)}
    <div id="sheet"><div role="dialog" aria-label={on.sheet.name}><i class="grab"></i><Sheet {...on.sheet.props} /></div></div>
  {/key}
{/if}
{#if on.pop}
  {#key on.pop}
    <div id="pop"><div role="dialog" aria-modal="true">{@render on.pop.what(on.pop.props)}</div></div>
  {/key}
{/if}
