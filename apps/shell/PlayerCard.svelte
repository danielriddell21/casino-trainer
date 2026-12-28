<!-- The player card. The front is one of four sides: the card itself, the streak, the badges or the career trophies. Settings are on the back -->
<script lang="ts">
  import { APPV, BUILD } from '@casino/state';
  import Badges from './card/Badges.svelte';
  import Front from './card/Front.svelte';
  import Streak from './card/Streak.svelte';
  import Trophies from './card/Trophies.svelte';
  import Probe from './Probe.svelte';
  import ProbeFoot from './ProbeFoot.svelte';
  import Settings from './settings/Settings.svelte';
  import { front, frontNow } from './player-card.ts';
  import { probe, probeClose } from './probe.svelte.ts';
  import { update, updateNow } from './update.svelte.ts';
  import { SSECS, settings, settingsNow } from './settings.ts';
  const SIDES: Record<string, typeof Front> = { '': Front, s: Streak, p: Badges, t: Trophies };
  const on = $derived((front.now, frontNow())), back = $derived((settings.now, settingsNow()));
</script>

<div id="psheet" class="hcard" data-probe={probe.on || undefined} role="dialog" aria-label="Player card">
  <div id="cbhead">
    <b data-k="probe">{probe.on ? 'Debug' : 'Settings'}</b>
    {#if probe.on}<button onclick={probeClose}>Close</button>{:else}<button data-k="setback">Flip back</button>{/if}
  </div>
  <div id="cbtabs">
    {#if back}{#each SSECS as [k, name]}<button data-k="setjump" data-v={k}>{name}</button>{/each}{/if}
  </div>
  <div id="pfront">
    {#if on}
      {const Side = $derived(SIDES[on.side])}
      <!-- a new box each time, so it can slide in -->
      {#key on}<div class="pfc{on.side ? ' sub' : ''}{on.career ? ' car' : ''}{on.enters ? ' in' : ''}"><Side {on} /></div>{/key}
    {/if}
  </div>
  <div id="profbody">{#if probe.on}<Probe />{:else if back}<Settings on={back} />{/if}</div>
  {#if probe.on}
    <ProbeFoot />
  {:else if update.ready}
    <button id="cbupd" onclick={updateNow}><span>New version ready</span>Update</button>
  {:else}
    <div id="cbsig"><i id="cbname">{back?.title}</i><span id="cbver">{#if back}Casino Trainer v{APPV} · build {BUILD}{/if}</span></div>
  {/if}
  <div class="cpull"></div>
</div>
