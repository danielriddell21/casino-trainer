<!-- Christmas's popups: the cracker, the presents, and asking to use motion -->
<script module lang="ts">
  import { parts } from '@casino/state';
  import { Buttons, Manager, Popup } from '@casino/ui';
  import { bangNow, pulled } from './christmas.ts';

  export { cracker, joke, motion, presents, won };
</script>

{#snippet motion()}
  <Popup title="Snowed in?" mood="wink">
    {#snippet say()}<p>Shake your phone and it all slides off. It asks to use motion first. The switch is in Settings.</p>{/snippet}
    <Buttons of={[{ t: 'Not now', x: 'shkno' }, { t: 'Continue', x: 'shkyes', pri: true }]} />
  </Popup>
{/snippet}

{#snippet cracker({ art }: { art: string })}
  <Popup title="Pull a cracker?">
    {#snippet say()}<p>That win earns you one. Grab an end.</p>{/snippet}
    <div class="xck" id="xck">{@html art}{#if (pulled.now, bangNow())}<span class="bang">BANG!</span>{/if}</div>
    <Buttons of={[{ t: 'Pull', x: 'pull', pri: true }]} />
  </Popup>
{/snippet}

{#snippet joke({ q, a, won }: { q: string; a: string; won?: string })}
  <Popup title={a ? "I'm here all week" : 'The hat suits me'} mood={a ? 'wink' : 'proud'}>
    {#snippet say()}<p>{a ? `${won} fell out too. It's yours.` : "And there's a joke in here."}</p>{/snippet}
    <div class="xslip"><span>{q}</span><b id="xans">{a}</b></div>
    <Buttons of={[{ t: a ? `Collect ${won}` : 'Go on…', x: a ? 'crack' : 'joke', pri: true }]} />
  </Popup>
{/snippet}

{#snippet presents()}
  <div class="xdf"><Manager px={118} who="m" /></div>
  <div class="xh" style="text-align:center">Merry Christmas!</div>
  <p style="text-align:center">You dropped in for Christmas, so I'm yours to keep. I brought presents.</p>
  <div class="xdg">
    <span><parts.shop.ItemPicture c="coin" id="snow" /><b>Snow coins</b></span>
    <span><parts.shop.ItemPicture c="cel" id="snow" /><b>Snowfall</b></span>
    <span><span class="shp" style="background:#0f2f20;font-size:34px">☃️</span><b>Badge</b></span>
  </div>
  <Buttons of={[{ t: 'Keep my look', x: 'dlater' }, { t: 'Use them all', x: 'dwear', pri: true }]} />
{/snippet}

{#snippet won({ c, id, name, why }: { c: string; id: string; name: string; why: string })}
  <parts.shop.Unlocked
    {c}
    {id}
    {name}
    says="{why}: done. It's yours to keep."
    width={118}
    buttons={[{ t: 'Later', x: 'dlater' }, { t: 'Use it', x: 'wear', v: `${c}.${id}`, pri: true }]}
  />
{/snippet}
