<!-- Loose Chip on screen: the question over the track, and a line under it that says what to do or what went wrong. Tap to jump, swipe down to roll under.
     With Animations off nothing runs: the same questions one at a time, answered with buttons -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { haptic, sfx, spd, type TableCard } from '@casino/state';
  import { info } from '@casino/rules';
  import type { Ask } from '../ask.ts';
  import Cards from '../Cards.svelte';
  import { fit } from '../pit-run/scene.ts';
  import type { Run } from '../run.svelte.ts';
  import { Dash, type Move, type Told } from './dash.ts';
  import { paint } from './scene.ts';

  let { run }: { run: Run } = $props();
  let w = $state(0);
  let h = $state(0);
  let across = $state(0); // the panel with the question
  let down = $state(0);
  let canvas = $state<HTMLCanvasElement>();
  let q = $state.raw<Ask>();
  let cards = $state.raw<TableCard[]>([]);
  let line = $state('');
  let look = $state(''); // of the line: good or bad
  let picked = $state(false); // an answer just given, in calm
  const wide = $derived(w > h);

  const dash = untrack(() => new Dash(run, tell, spd()));
  show();

  function howTo() {
    if (dash.still) return 'Pick your move.';
    if (dash.q.g === 'rl') return 'Tap to jump for yes, swipe down for no';
    if (dash.fork !== null) return 'Jump the fork to split, or swipe down past it';
    const twice = dash.moves.includes('D') ? ', twice to double' : '';
    return `Tap to hit${twice}, swipe down to stand`;
  }
  function show() {
    q = dash.q;
    cards = q.cards;
    line = howTo();
    look = '';
    picked = false;
  }

  /* a hit can be right and still bust: he says so, or it looks like a mistake */
  function rightLine() {
    const now = dash.last?.cards;
    if (now && info(now).t > 21) return 'Bust, but it was the right move';
    return `Right. ${dash.last?.q.short}`;
  }
  function wrongLine() {
    let after = '';
    if (dash.phase === 'spill') after = '. Grab your coins!';
    if (dash.phase === 'fall') after = '. No coins left to lose';
    return `${dash.last?.q.short}${after}`;
  }
  function tell(what: Told) {
    if (what === 'ask') queueMicrotask(show);
    if (what === 'past') line = howTo();
    if (what === 'jump' || what === 'double') haptic('tick');
    if (what === 'coin') sfx('coin');
    if (what !== 'right' && what !== 'wrong') return;
    /* once it has worked out what comes of it */
    queueMicrotask(() => {
      const { last } = dash;
      cards = last?.cards || cards;
      look = what === 'right' ? 'good' : 'bad';
      line = what === 'right' ? rightLine() : wrongLine();
      picked = dash.phase === 'still';
    });
  }

  $effect(() => {
    if (!canvas || !w || !h) return;
    const c = fit(canvas, w, h);
    const view = { w, h, left: wide ? across : 0, top: wide ? 0 : down };
    if (!dash.still) {
      return run.loop(dt => {
        dash.step(dt);
        paint(c, view, dash);
      });
    }
    void q;
    void picked;
    paint(c, view, dash);
    /* again once its pictures have come */
    const again = setTimeout(() => paint(c, view, dash), 300);
    return () => clearTimeout(again);
  });

  const listen = (box: HTMLElement) => run.swipes(
    box,
    way => {
      if (way === 'up') dash.tap();
      if (way === 'down') dash.duck();
    },
    () => dash.tap(),
  );
  const pick = (v: string) => dash.pick((dash.q.g === 'rl' ? { yes: 'H', no: 'S' }[v] : v) as Move);
</script>

<div class={['lc', { wide, calm: run.calm }]} bind:clientWidth={w} bind:clientHeight={h} {@attach listen}>
  <canvas bind:this={canvas} aria-hidden="true"></canvas>
  <div class="lcq" bind:offsetWidth={across} bind:offsetHeight={down}>
    {#if q}
      <div class="lcask" aria-live="polite">
        {#if q.up}
          <Cards {cards} high={cards.length > 3 ? 36 : 48} />
          <b>{cards === q.cards ? q.total : info(cards).t}</b>
          <span><small>Dealer</small><Cards cards={[q.up]} /></span>
        {:else}
          <p><b>{q.lead}</b>{q.text}</p>
          <strong>{q.offer}?</strong>
        {/if}
      </div>
    {/if}
  </div>
  <div class="lcfoot">
    <p class={['lcsay', look]} role="status">{line}</p>
    {#if run.calm && q && !run.ended}
      {#if picked}
        <button class="btn pri" onclick={() => dash.goOn()}>Next</button>
      {:else}
        <div class="lcways">
          {#each q.answers as a}<button style="--look:{a.look}" data-k="lcmove" data-v={a.v} onclick={() => pick(a.v)}>{a.t}</button>{/each}
        </div>
      {/if}
    {/if}
  </div>
</div>
