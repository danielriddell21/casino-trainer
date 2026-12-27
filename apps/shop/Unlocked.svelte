<!-- Something new to wear: its picture, and what the floor manager says about it -->
<script lang="ts">
  import { Buttons, Popup } from '@casino/ui';
  import ItemPicture from './ItemPicture.svelte';
  let { c, id, name, says, width, buttons }: { c: string; id: string; name: string; says: string; width: number; buttons: any[] } = $props();
</script>

<div style="text-align:center"><span class="unl" style:width="{width}px"><ItemPicture {c} {id} /></span></div>
<Popup title="Unlocked: {name}" center>
  {#snippet say()}<p style="text-align:center">{says}</p>{/snippet}
  <Buttons of={buttons} />
</Popup>
