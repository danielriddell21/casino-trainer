<!-- What the Legend says once every table is beaten, and the job -->
<script lang="ts">
  import { Manager } from '@casino/ui';
  const LINES = [
    ['doubt', "That's the last of my chips. No more bets."],
    ['watch', "Kit, Sonny, Munro, Ashby, the Comte, Ruby. Now me. Nobody's done that."],
    ['smug', 'So stop beating my table, and come and run it.'],
  ];
  let { n }: { n: number } = $props();
  const line = $derived(LINES[n]);
</script>

<div class="who"><Manager mood={line ? line[0] : 'wink'} px={300} who="l" /></div>
{#if line}
  <div class="say">{line[1]}</div>
  <button class="btn pri" data-a="offer" data-v={n + 1}>{n < 2 ? 'Go on' : 'What\'s the job?'}</button>
{:else}
  <div class="job">
    <h2>Dealer wanted</h2>
    <dl><dt>Where</dt><dd>The Lucky Comet, Las Vegas</dd><dt>Pay</dt><dd>Tips only</dd><dt>Start</dt><dd>Tonight</dd></dl>
  </div>
  <div class="row"><button class="btn" data-a="map">Sleep on it</button><button class="btn pri" data-a="takejob">Take the job</button></div>
{/if}
