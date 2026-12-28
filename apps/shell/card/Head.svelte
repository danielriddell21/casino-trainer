<!-- The top of each side of the player card. The card itself leads to the Shop and Settings; the other sides lead back to it -->
<script lang="ts">
  import { update } from '../update.svelte.ts';
  /* the gear: eight teeth round a hole */
  const GEAR = [
    'M10 4.7L10.3 1.5L13.7 1.5L14 4.7L15.8 5.4L18.2 3.4L20.6 5.8L18.6 8.2L19.3 10L22.5 10.3L22.5 13.7L19.3 14L18.6 15.8',
    'L20.6 18.2L18.2 20.6L15.8 18.6L14 19.3L13.7 22.5L10.3 22.5L10 19.3L8.2 18.6L5.8 20.6L3.4 18.2L5.4 15.8L4.7 14',
    'L1.5 13.7L1.5 10.3L4.7 10L5.4 8.2L3.4 5.8L5.8 3.4L8.2 5.4ZM12 8.4a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2Z',
  ].join('');
  let { small, big, sub, sale }: { small: string; big: string; sub?: boolean; sale?: any } = $props();
</script>

<div class="pch">
  <div><small>{small}</small><b>{big}</b></div>
  {#if sub}
    <button class="pcbk" data-k="pcs" data-v="">‹ Card</button>
  {:else}
    <div id="psbtn">
      <button id="psshop" data-k="shop">{sale ? 'Shop · sale' : 'Shop'}</button>
      <button class="gear" data-k="open" aria-label={update.ready ? 'Settings, new version ready' : 'Settings'}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill-rule="evenodd" d={GEAR} />
        </svg>
        {#if update.ready}<i class="updot"></i>{/if}
      </button>
    </div>
  {/if}
</div>
