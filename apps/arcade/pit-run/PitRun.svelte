<!-- Pit Run on screen: the question over the running floor, with the three lanes as buttons too, and the boss when he is close.
     With Animations off nothing runs: the same questions, one at a time -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { haptic, sfx } from '@casino/state';
  import { Manager } from '@casino/ui';
  import type { Ask } from '../ask.ts';
  import Cards from '../Cards.svelte';
  import type { Run } from '../run.svelte.ts';
  import { fit, paint } from './scene.ts';
  import { type Moment, SAFE, Track } from './track.ts';

  let { run }: { run: Run } = $props();
  let w = $state(0);
  let h = $state(0);
  let across = $state(0); // the panel with the question
  let down = $state(0);
  let canvas = $state<HTMLCanvasElement>();
  let q = $state.raw<Ask>();
  let lane = $state(1);
  let picked = $state(-1); // the answer just given, in calm
  let boss = $state<{ mood: string; head: string; text: string } | null>(null);
  const wide = $derived(w > h);

  const LEAVES = 2600; // ms the boss stays to say it
  let leaving: ReturnType<typeof setTimeout>;
  function says(mood: string, head: string, text: string, stays = false) {
    clearTimeout(leaving);
    boss = { mood, head, text };
    if (!stays) leaving = setTimeout(() => { boss = null; }, LEAVES);
  }

  /* why the lane was wrong, and how close he is */
  function caughtOut(wrong: Ask, over: boolean) {
    says(over ? 'smug' : 'watch', over ? 'Got you!' : 'Mind the carpet!', `${wrong.short}.`, over);
  }

  let asked: Ask;
  const track = untrack(() => (run.calm ? null : new Track(run, tell)));
  function tell(what: Moment) {
    if (what === 'coin') sfx('coin');
    if (what === 'safe') says('sad', 'You’ve lost me!', 'I’ll get you next time.');
    if (what === 'wrong') caughtOut(asked, false);
    if (what !== 'ask') return;
    queueMicrotask(() => {
      asked = track?.now?.q as Ask;
      q = asked;
    });
  }

  $effect(() => {
    if (!track || !canvas || !w || !h) return;
    const c = fit(canvas, w, h);
    const view = { w, h, left: wide ? across : 0, top: wide ? 0 : down };
    return run.loop(dt => {
      track.step(dt);
      paint(c, view, track);
      if (track.caught && boss?.mood !== 'smug') caughtOut(asked, true);
    });
  });

  function go(to: number) {
    if (!track) return;
    track.go(to);
    if (lane !== track.lane) haptic('tick');
    lane = track.lane;
  }
  const listen = (box: HTMLElement) => run.swipes(
    box,
    way => {
      if (way === 'left') go(lane - 1);
      if (way === 'right') go(lane + 1);
    },
    x => {
      const from = wide ? across : 0;
      if (x >= from) go(Math.floor(((x - from) / (w - from)) * 3));
    },
  );

  /* ---- calm: the same rule, with no running */
  let chased = 0; // right answers to go until the boss gives up
  untrack(() => { if (run.calm) q = run.ask({ n: 3 }); });
  function pick(at: number) {
    if (track) {
      go(at);
      return;
    }
    if (!q || q.done || run.ended) return;
    picked = at;
    const { ok } = run.answer(q, q.answers[at].v);
    if (ok) {
      run.points(100);
      chased = Math.max(0, chased - 1);
      says('happy', 'That’s right', `${q.short}.`, true);
      return;
    }
    const over = chased > 0;
    chased = SAFE;
    caughtOut(q, over);
    if (over) run.over();
  }
  function next() {
    boss = null;
    picked = -1;
    q = run.ask({ n: 3 });
  }
  const mark = (at: number) => {
    if (track) return lane === at ? 'on' : '';
    if (picked < 0) return '';
    if (q?.answers[at].right) return 'yes';
    return picked === at ? 'no' : 'off';
  };
</script>

<div class={['pit', { wide, calm: run.calm }]} bind:clientWidth={w} bind:clientHeight={h} {@attach listen}>
  {#if !run.calm}<canvas bind:this={canvas} aria-hidden="true"></canvas>{/if}
  <div class="pitq" bind:offsetWidth={across} bind:offsetHeight={down}>
    {#if q}
      <div class="pitask" aria-live="polite">
        {#if q.up}
          <span><small>You</small><Cards cards={q.cards} /></span>
          <b>{q.total}</b>
          <span><small>Dealer</small><Cards cards={[q.up]} /></span>
        {:else}
          <p><b>{q.lead}</b>{q.text}</p>
        {/if}
      </div>
      <div class="pitways">
        {#each q.answers as a, i}
          <button class={mark(i)} style="--look:{a.look}" data-k="pitlane" onclick={() => pick(i)}>{a.t}</button>
        {/each}
      </div>
    {/if}
  </div>
  {#if boss}
    <div class="pitboss" role="status"><Manager mood={boss.mood} px={wide ? 110 : 130} /><p><b>{boss.head}</b>{boss.text}</p></div>
  {/if}
  {#if run.calm && picked >= 0 && !run.ended}
    <div class="pitnext"><button class="btn pri" onclick={next}>Next</button></div>
  {/if}
</div>
