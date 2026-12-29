<!-- A card or a chip in Stack 21, `size` high. The chips are the player's own set -->
<script lang="ts">
  import { chipCls } from '@casino/state';
  import { Card } from '@casino/ui';
  import type { Piece } from './stack.ts';
  let { of, size }: { of: Piece; size: number } = $props();
  const red = $derived(of.card?.s === '♥' || of.card?.s === '♦');
</script>

{#if of.card}
  <span class="s21-card" style="--cw:{size / 1.4}px"><Card face={{ r: of.card.r, s: of.card.s, look: red ? 'card red' : 'card' }} /></span>
{:else}
  <span class="chip {chipCls(of.chip as number)} s21-chip" style="width:{size}px;height:{size}px;font-size:{Math.round(size * 0.29)}px">£{of.chip}</span>
{/if}
