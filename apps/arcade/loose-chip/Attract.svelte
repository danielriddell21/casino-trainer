<!-- Loose Chip on its cabinet's screen: the same track with nobody at the controls. It always makes the right move -->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { Ask } from '../ask.ts';
  import { clock } from '../input.ts';
  import { fit } from '../pit-run/scene.ts';
  import type { Run } from '../run.svelte.ts';
  import { Dash } from './dash.ts';
  import { paint } from './scene.ts';
  let { still, g }: { still: boolean; g: string } = $props();
  let canvas: HTMLCanvasElement;

  const MOVES = ['H', 'S', 'D', 'P', 'H'];
  const OFFERS = ['17:1', '35:1', '8:1'];
  /* a run that asks nothing and counts nothing */
  let turn = -1;
  const demo = {
    g: untrack(() => g),
    calm: false,
    rnd: () => 0,
    ask() {
      turn++;
      const best = MOVES[turn % MOVES.length];
      return { g, cards: [], moves: best === 'P' ? ['H', 'S', 'P'] : ['H', 'S', 'D'], right: best, offer: OFFERS[turn % 3] } as unknown as Ask;
    },
    hit: () => ({ cards: [{ r: '7', s: '♥' }], ask: null }),
    answer: () => ({ ok: true, why: '' }),
    points() {},
  } as unknown as Run;

  $effect(() => {
    const c = fit(canvas, 188, 188);
    const dash = untrack(() => new Dash(demo, () => {}, 1));
    const view = { w: 188, h: 188, left: 0, top: 0 };
    const move = (dt: number) => {
      const next = dash.fork ?? dash.card;
      const best = dash.moves.includes(dash.q.right) ? dash.q.right : 'H';
      if (dash.phase === 'ask' && next < 200) {
        if (best === 'S') dash.duck();
        else if (!dash.hops || (best === 'D' && dash.high > 100)) dash.tap();
      }
      dash.step(dt);
      paint(c, view, dash);
    };
    for (let i = 0; i < 55; i++) dash.step(0.05);
    paint(c, view, dash);
    /* a still one is painted again once its pictures have come */
    if (!still) return clock(() => true, move);
    const again = setTimeout(() => paint(c, view, dash), 300);
    return () => clearTimeout(again);
  });
</script>

<canvas bind:this={canvas} style="width:100%;height:100%;display:block" aria-hidden="true"></canvas>
