<!-- The boarding pass for the next casino abroad, under the map the plane crosses -->
<script lang="ts">
  import { gbp } from '@casino/state';
  import Maps from './Maps.svelte';
  import { PLANE } from './art.ts';
  import { V } from './venues.ts';
  import { flyNow, maps } from './map.ts';
  let { d, from, to }: { d: number; from: string; to: string } = $props();
  const gone = $derived((maps.now, flyNow()));
</script>

<Maps />
<div class="pass">
  <header><span>Boarding pass</span><span>One way</span></header>
  <div class="rt"><span>{from}</span><span style="width:26px;height:26px;filter:invert(1)">{@html PLANE}</span><span>{to}</span></div>
  <div class="in"><span>Table<b>{V[d].n}</b></span><span style="text-align:right">Minimum bet<b>{gbp(V[d].min)}</b></span></div>
  <div class="tr"><button class="btn" data-a="board" data-v={d} disabled={gone}>{gone ? 'In the air' : 'Board'}</button></div>
</div>
