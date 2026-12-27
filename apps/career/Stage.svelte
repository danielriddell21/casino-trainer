<!-- The scene that is open, and the sheet and the popup over it -->
<script lang="ts">
  import { holdFocus, Sheet } from '@casino/ui';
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
    {const Inside = $derived(on.sheet.what)}
    <Sheet id="sheet" name={on.sheet.name}><Inside {...on.sheet.props} /></Sheet>
  {/key}
{/if}
{#if on.pop}
  {#key on.pop}
    <div id="pop"><div role="dialog" aria-modal="true" tabindex="-1" {@attach box => holdFocus(box)}>{@render on.pop.what(on.pop.props)}</div></div>
  {/key}
{/if}
