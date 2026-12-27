<!-- What the floor manager says over a table: a tip that drops from its top edge, and a panel with buttons at its foot. blackjack.ts places both -->
<script lang="ts">
  import { Buttons, Manager, Says } from '@casino/ui';
  import { panel, panelNow, type Tip, tipNow, tipbox } from './blackjack.ts';
  const bj = $derived((tipbox.now, tipNow('bj')));
  const rl = $derived((tipbox.now, tipNow('rl')));
  const ask = $derived((panel.now, panelNow()));
  /* the same words for a screen reader, which misses a box that appears with its text already in it */
  const plain = (t: { who: string; text: string } | null) => (t ? `${t.who}. ${t.text.replace(/<[^>]*>/g, ' ')}` : '');
</script>

{#snippet tip(t: Tip | null)}
  {#if t}
    <div class="fmtip">
      <Manager mood={t.mood} px={48} />
      <div><b class="thd">{t.who}</b>{@html t.text}{#if t.also}<div class="bsay">“{t.also}”</div>{/if}</div>
    </div>
  {/if}
{/snippet}

<div class="coach rline tdrop" id="rmsg" data-k="rclose" hidden>{@render tip(rl)}</div>
<div class="coach tdrop" id="bdrop" hidden>{@render tip(bj)}</div>
<div class="coach" id="tpan" hidden>
  {#if ask}
    <Says mood={ask.mood} px={48}><b class="thd">{ask.who}</b>{@html ask.text}</Says>
    <Buttons of={ask.buttons} />
  {/if}
</div>
<p class="heard" role="status">{plain(bj)}</p>
<p class="heard" role="status">{plain(rl)}</p>
<p class="heard" role="status">{plain(ask)}</p>
