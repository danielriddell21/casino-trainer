<!-- The arcade's popups: how to play, a pause, and how a run went -->
<script module lang="ts">
  import { gbp } from '@casino/state';
  import { Buttons, Popup } from '@casino/ui';

  interface Over { name: string; score: number; right: number; coins: number; missed: string[]; best: { isNew: boolean; was: number } }
  const n = (x: number) => x.toLocaleString('en-GB');

  export { how, over, paused };
</script>

{#snippet how({ name, lines }: { name: string; lines: string[] })}
  <Popup title={name} mood="wink">
    <ul class="gl" style="margin:6px 0 12px">{#each lines as line}<li>{line}</li>{/each}</ul>
    <Buttons of={[{ t: 'Not now', k: 'xclose' }, { t: 'Play', k: 'arcbegin', pri: true }]} />
  </Popup>
{/snippet}

{#snippet paused({ name }: { name: string })}
  <Popup title="{name} is paused">
    {#snippet say()}<p>Stop here and you keep your score and your coins.</p>{/snippet}
    <Buttons of={[{ t: 'Stop', k: 'arcstop' }, { t: 'Carry on', k: 'xclose', pri: true }]} />
  </Popup>
{/snippet}

{#snippet over({ name, score, right, coins, missed, best }: Over)}
  <Popup title="{name}: {n(score)}" mood={best.isNew ? 'wow' : 'happy'}>
    {#snippet say()}
      <p>
        {#if best.isNew}<b style="color:var(--gold)">New best!</b>{:else}Best {n(best.was)}{/if}
        {` · ${right} right · +${gbp(coins)}`}
      </p>
    {/snippet}
    {#if missed.length}
      <p class="note" style="margin:0 0 4px">Worth another look:</p>
      <ul class="gl" style="margin:0 0 12px">{#each missed.slice(0, 3) as line}<li>{line}</li>{/each}</ul>
    {/if}
    <Buttons of={[{ t: 'Back', k: 'arcback' }, { t: 'Go again', k: 'arcagain', pri: true }]} />
  </Popup>
{/snippet}
