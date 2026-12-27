<!-- What the shop tells you between hands -->
<script module lang="ts">
  import { Buttons, Manager } from '@casino/ui';
  import Unlocked from './Unlocked.svelte';

  export { newFace, unlocked };
</script>

{#snippet unlocked({ c, id, name, kind, price }: { c: string; id: string; name: string; kind: string; price: number })}
  <Unlocked
    {c}
    {id}
    {name}
    says="{kind}. You can buy it for £{price.toLocaleString()}."
    width={102}
    buttons={[{ t: 'Later', k: 'xclose' }, { t: 'See shop', k: 'shsee', v: `${c}.${id}`, pri: true }]}
  />
{/snippet}

{#snippet newFace({ id, name, says }: { id: string; name: string; says: string })}
  <div style="text-align:center"><Manager px={110} who={id} /></div>
  <div class="xh" style="text-align:center">New face: {name}</div>
  <p style="text-align:center">“{says}”</p>
  <p class="note" style="text-align:center;margin:0 0 12px">Now in the shop under Floor manager.</p>
  <Buttons of={[{ t: 'Later', k: 'xclose' }, { t: 'See shop', k: 'fmshop', v: id, pri: true }]} />
{/snippet}
