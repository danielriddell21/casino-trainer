<!-- Double Time on its cabinet's screen: the road with nobody at the buttons, and every beat hit -->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { Ask } from '../ask.ts';
  import { clock } from '../input.ts';
  import { askBet } from './bets.ts';
  import Road from './Road.svelte';
  import { nextUp, start, step, tap } from './song.ts';
  let { still, g }: { still: boolean; g: string } = $props();
  let tick = $state(0);
  let w = $state(0);

  const HANDS = [['10♠', '6♥', '10♦'], ['A♥', '7♣', '9♠'], ['8♠', '8♦', '6♣'], ['5♥', '6♠', '5♦']]
    .map(hand => hand.map(c => ({ r: c.slice(0, -1), s: c.slice(-1) })));
  let turn = 0;
  function ask() {
    turn++;
    const [a, b, up] = HANDS[turn % HANDS.length];
    return g === 'bj' ? { cards: [a, b], up } as Ask : askBet(n => (turn * 5) % n);
  }
  const song = untrack(() => start<Ask>(false));

  function move(dt: number) {
    step(song, dt, ask);
    const next = nextUp(song);
    if (next && song.at >= next.beat) tap(song, () => true);
    song.row = 0;
    song.bpm = 92;
    tick++;
  }
  $effect(() => {
    untrack(() => { while (song.at < 11) move(0.05); });
    if (!still) return clock(() => true, move);
  });
</script>

<div class="dtdemo" bind:clientWidth={w}>{#if w}<Road {song} {tick} {w} h={w} top={8} />{/if}</div>
