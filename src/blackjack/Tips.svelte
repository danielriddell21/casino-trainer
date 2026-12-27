<!-- What the floor manager says over a table: a tip that drops from its top edge, and a panel with buttons at its foot. blackjack.ts places both -->
<script lang="ts">
  import Manager from '../shared/ui/Manager.svelte';
  import { panel, panelNow, tipNow, tipbox } from './blackjack.ts';
  const bj = $derived((tipbox.now, tipNow('bj'))), rl = $derived((tipbox.now, tipNow('rl'))), ask = $derived((panel.now, panelNow()));
</script>

{#snippet tip(t)}
  {#if t}
    <div class="fmtip"><Manager mood={t.mood} px={48} /><div><b class="thd">{t.who}</b>{@html t.text}{#if t.also}<div class="bsay">“{t.also}”</div>{/if}</div></div>
  {/if}
{/snippet}

<div class="coach rline tdrop" id="rmsg" data-k="rclose" hidden>{@render tip(rl)}</div>
<div class="coach tdrop" id="bdrop" hidden>{@render tip(bj)}</div>
<div class="coach" id="tpan" hidden>
  {#if ask}
    <div class="fmsay"><Manager mood={ask.mood} px={48} /><div class="fmb"><b class="thd">{ask.who}</b>{@html ask.text}</div></div>
    <div class="row2">{#each ask.buttons as b}<button class={b.pri ? 'btn pri' : 'btn'} data-k={b.k} data-v={b.v}>{b.t}</button>{/each}</div>
  {/if}
</div>
