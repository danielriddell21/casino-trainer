<!-- Christmas's popups: the cracker, the presents, and asking to use motion -->
<script module lang="ts">
  import Manager from '../shared/ui/Manager.svelte';
  import Popup from '../shared/ui/Popup.svelte';
  import { bangNow, pulled } from './christmas.ts';
  import ItemPicture from '../shop/ItemPicture.svelte';

  export { cracker, joke, motion, presents, won };
</script>

{#snippet motion()}
  <Popup title="Snowed in?" mood="wink">
    {#snippet say()}<p>Shake your phone and it all slides off. It asks to use motion first. The switch is in Settings.</p>{/snippet}
    <div class="row2"><button class="btn" data-x="shkno">Not now</button><button class="btn pri" data-x="shkyes">Continue</button></div>
  </Popup>
{/snippet}

{#snippet cracker({ art })}
  <Popup title="Pull a cracker?">
    {#snippet say()}<p>That win earns you one. Grab an end.</p>{/snippet}
    <div class="xck" id="xck">{@html art}{#if (pulled.now, bangNow())}<span class="bang">BANG!</span>{/if}</div>
    <button class="btn pri" data-x="pull" style="width:100%">Pull</button>
  </Popup>
{/snippet}

{#snippet joke({ q, a, won })}
  <Popup title={a ? "I'm here all week" : 'The hat suits me'} mood={a ? 'wink' : 'proud'}>
    {#snippet say()}<p>{a ? `${won} fell out too. It's yours.` : "And there's a joke in here."}</p>{/snippet}
    <div class="xslip"><span>{q}</span><b id="xans">{a}</b></div>
    <button class="btn pri" data-x={a ? 'crack' : 'joke'} style="width:100%">{a ? `Collect ${won}` : 'Go on…'}</button>
  </Popup>
{/snippet}

{#snippet presents()}
  <div class="xdf"><Manager px={118} who="m" /></div>
  <div class="xh" style="text-align:center">Merry Christmas!</div>
  <p style="text-align:center">You dropped in for Christmas, so I'm yours to keep. I brought presents.</p>
  <div class="xdg">
    <span><ItemPicture c="coin" id="snow" /><b>Snow coins</b></span>
    <span><ItemPicture c="cel" id="snow" /><b>Snowfall</b></span>
    <span><span class="shp" style="background:#0f2f20;font-size:34px">☃️</span><b>Badge</b></span>
  </div>
  <div class="row2"><button class="btn" data-x="dlater">Keep my look</button><button class="btn pri" data-x="dwear">Use them all</button></div>
{/snippet}

{#snippet won({ c, id, name, why })}
  <div style="text-align:center"><span class="xwp"><ItemPicture {c} {id} /></span></div>
  <Popup title="Unlocked: {name}" center>
    {#snippet say()}<p style="text-align:center">{why}: done. It's yours to keep.</p>{/snippet}
    <div class="row2"><button class="btn" data-x="dlater">Later</button><button class="btn pri" data-x="wear" data-v="{c}.{id}">Use it</button></div>
  </Popup>
{/snippet}
