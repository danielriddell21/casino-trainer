<!-- What the shop tells you between hands -->
<script module lang="ts">
  import Manager from '../shared/ui/Manager.svelte';
  import Popup from '../shared/ui/Popup.svelte';
  import ItemPicture from './ItemPicture.svelte';

  export { newFace, unlocked };
</script>

{#snippet unlocked({ c, id, name, kind, price })}
  <div style="text-align:center"><span style="display:inline-block;width:102px;height:72px"><ItemPicture {c} {id} /></span></div>
  <Popup title="Unlocked: {name}" center>
    {#snippet say()}<p style="text-align:center">{kind}. You can buy it for £{price.toLocaleString()}.</p>{/snippet}
    <div class="row2"><button class="btn" data-k="xclose">Later</button><button class="btn pri" data-k="shsee" data-v="{c}.{id}">See shop</button></div>
  </Popup>
{/snippet}

{#snippet newFace({ id, name, says })}
  <div style="text-align:center"><Manager px={110} who={id} /></div>
  <div class="xh" style="text-align:center">New face: {name}</div>
  <p style="text-align:center">“{says}”</p>
  <p class="note" style="text-align:center;margin:0 0 12px">Now in the shop under Floor manager.</p>
  <div class="row2"><button class="btn" data-k="xclose">Later</button><button class="btn pri" data-k="fmshop" data-v={id}>See shop</button></div>
{/snippet}
