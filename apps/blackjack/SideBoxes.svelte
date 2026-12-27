<!-- Your side bets while they are settled: they slide from their spots to over your bet, then say what they won or lost. blackjack.ts moves them -->
<script lang="ts">
  import { Stack } from '@casino/ui';
  import { sides, sidesNow } from './blackjack.ts';
  const show = $derived((sides.now, sidesNow()));
</script>

<div class="sanim" id="sanim" hidden>
  {#key show.hand}
    {#each show.boxes as b}
      <div class={b.look ? `sa ${b.look}` : 'sa'} data-sk={b.k}>
        <div class="sl2">{b.t}</div><Stack list={b.list} size={26} /><div class="rs">{b.says}</div>
      </div>
    {/each}
  {/key}
</div>
