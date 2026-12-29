<!-- Pit Run on its cabinet's screen: the same floor with nobody at the controls. It always takes the right lane -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { type Ask, LOOKS } from '../ask.ts';
  import { clock } from '../input.ts';
  import type { Run } from '../run.svelte.ts';
  import { fit, paint } from './scene.ts';
  import { Track } from './track.ts';
  let { still, g }: { still: boolean; g: string } = $props();
  let canvas: HTMLCanvasElement;

  const SHOW: Record<string, string[]> = { bj: ['Hit', 'Stand', 'Double'], rl: ['17:1', '35:1', '8:1'] };
  let turn = 0;
  /* a run that asks nothing and counts nothing */
  const demo = {
    rnd: () => turn % 3,
    ask() {
      turn += 2;
      const looks = [LOOKS.H, LOOKS.S, LOOKS.D];
      return { answers: SHOW[g].map((t, i) => ({ t, v: t, right: i === turn % 3, look: looks[i] })) } as Ask;
    },
    answer: () => ({ ok: true, why: '' }),
    points() {},
  } as unknown as Run;

  $effect(() => {
    const c = fit(canvas, 188, 188);
    const track = untrack(() => new Track(demo, () => {}));
    const view = { w: 188, h: 188, left: 0, top: 0 };
    const move = (dt: number) => {
      track.time = 4;
      track.step(dt);
      const gate = track.now;
      if (gate && gate.z < 4) track.go(gate.q.answers.findIndex(a => a.right));
      paint(c, view, track);
    };
    for (let i = 0; i < 40; i++) track.step(0.05);
    paint(c, view, track);
    /* a still one is painted again once its pictures have come */
    if (!still) return clock(() => true, move);
    const again = setTimeout(() => paint(c, view, track), 300);
    return () => clearTimeout(again);
  });
</script>

<canvas bind:this={canvas} style="width:100%;height:100%;display:block" aria-hidden="true"></canvas>
