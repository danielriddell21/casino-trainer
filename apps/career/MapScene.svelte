<!-- The map with what comes next along the bottom -->
<script lang="ts">
  import { Manager } from '@casino/ui';
  import Maps from './Maps.svelte';
  import { SH } from './shift.ts';
  import { ST, cur, nextM, starsN } from './progress.ts';
  import { V } from './venues.ts';
  import { seal } from './art.ts';
  import { segment } from './map.ts';
  const c = cur();
  const v = V[Math.min(c, 6)];
  const k = c < 7 ? nextM(c) : 0;
  const shift = ST.sh.findIndex(s => !s);
</script>

{#snippet dock(title: string, text: string, go: string, a: string, at?: number)}
  <div><b>{title}</b><span class="sm mut">{text}</span></div>
  <button class="btn pri" data-a={a} data-v={at}>{go}</button>
{/snippet}

<Maps />
<div class="mh">
  <button class="ico" style="background:#04120ccc" data-a="profile" aria-label="Back to profile">‹</button>
  {#if c > 3}<div class="seg" role="group" aria-label="Map" {@attach segment}>
    <button data-a="mv" data-v="uk">UK</button><button data-a="mv" data-v="intl">International</button>
  </div>{/if}
  <span class="tst">★ {starsN()}</span>
</div>
<div class="dock">
  <span class="fmb">{#if c > 6}<Manager mood="smug" px={62} who="l" />{:else}{@html seal(c, 52, 'sl')}{/if}</span>
  {#if c < 7}
    {@render dock(k < 3 ? v.ms[k][2] : 'Beat ' + v.boss[1], `${v.c}, ${k < 3 ? `mission ${k + 1} of 3` : 'boss table'}`, 'Play', 'venue', c)}
  {:else if !ST.job}
    {@render dock('Every table beaten', 'The Legend wants a word', 'Go', 'offer')}
  {:else if shift >= 0}
    {@render dock(`Shift ${shift + 1}: ${SH[shift].n}`, 'Las Vegas, dealer\'s side', 'Work', 'venue', 6)}
  {:else}
    {@render dock('You run the floor', 'Replay any table or shift', 'Vegas', 'venue', 6)}
  {/if}
</div>
