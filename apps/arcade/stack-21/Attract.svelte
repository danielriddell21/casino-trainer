<!-- Stack 21 on its cabinet's screen, playing by itself: a card falls and makes 21, or a chip and makes the win -->
<script lang="ts">
  import { chipCls } from '@casino/state';
  let { still, g }: { still: boolean; g: string } = $props();
  const CARDS = [['K♠', '4♥'], ['9♣'], ['A♠', '5♣', '5♦'], ['7♦', 'J♥'], ['Q♦']];
  const CHIPS = [['100', '25'], ['25', '25'], ['10', '10', '5'], ['25', '2', '2'], ['5']];
  const look = (piece: string) => {
    if (g === 'rl') return chipCls(Number(piece));
    return /[♥♦]/.test(piece) ? 'red' : '';
  };
</script>

<div class={['s21-demo', { still }]} aria-hidden="true">
  {#each g === 'rl' ? CHIPS : CARDS as column}
    <div>{#each column as piece, i}<i class={[look(piece), i === 2 && column !== CHIPS[3] && 'fall']}>{g === 'rl' ? `£${piece}` : piece}</i>{/each}</div>
  {/each}
</div>
