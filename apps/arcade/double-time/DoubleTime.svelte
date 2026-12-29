<!-- Double Time on screen: the road, how it is going above it, and the four answers under it.
     With Animations off nothing moves: the same questions wait at the line, one at a time -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { SET, sfx } from '@casino/state';
  import { type Ask, LOOKS } from '../ask.ts';
  import type { Run } from '../run.svelte.ts';
  import { askBet, PAYS } from './bets.ts';
  import Road from './Road.svelte';
  import { band, doubled, finished, LIVES, nextUp, type Note, start, step, tap, times } from './song.ts';

  let { run }: { run: Run } = $props();
  let w = $state(0);
  let h = $state(0);
  let tick = $state(0);
  let picked = $state.raw<Note<Ask>>(); // the question just answered, in calm
  let wrong = $state.raw<Ask>(); // what the last mistake was about, for as long as its place on the road is free

  const MOVES = [['H', 'Hit'], ['S', 'Stand'], ['D', 'Double'], ['P', 'Split']].map(([v, t]) => ({ v, t, look: LOOKS[v] }));
  const song = untrack(() => start<Ask>(run.calm));
  const buttons = untrack(() => (run.g === 'bj' ? MOVES : PAYS));
  const ask = () => (run.g === 'bj' ? run.ask() : askBet(run.rnd));
  untrack(() => step(song, 0, ask));

  const now = $derived.by(() => {
    void tick;
    const next = nextUp(song);
    return { next, can: next?.ask.moves, row: song.row, times: times(song.row), fast: doubled(song), lives: song.lives };
  });

  /* what is left to do once a question is over, however it went */
  function after(note: Note<Ask>) {
    run.points(song.score - run.score);
    if (note.grade === 'wrong' || note.grade === 'missed') wrong = note.ask;
    if (run.calm) picked = note;
    else if (finished(song)) run.over();
    tick++;
  }

  $effect(() => {
    if (run.calm) return;
    return run.loop(dt => {
      const was = song.at;
      const missed = step(song, dt, ask);
      for (const sound of band(was, song.at, doubled(song))) if (!sound.startsWith('bass') || SET.mus !== 'off') sfx(sound);
      if (missed) {
        run.credit(false, '', `${missed.ask.short}.`);
        after(missed);
      }
      if (wrong && !finished(song) && !song.notes.some(n => n.ask === wrong)) wrong = undefined;
      tick++;
    });
  });

  function play(v: string) {
    if (run.paused || run.ended || picked || (now.can?.length && !now.can.includes(v))) return;
    const note = tap(song, q => run.answer(q, v).ok);
    if (note) after(note);
  }
  function next() {
    picked = undefined;
    wrong = undefined;
    if (finished(song)) {
      run.over();
      return;
    }
    step(song, 0, ask);
    tick++;
  }
  /* the beat is when the finger comes down. A click without one is from the keys or a screen reader */
  function key(e: KeyboardEvent) {
    const at = Number(e.key) - 1;
    if (!e.repeat && buttons[at]) play(buttons[at].v);
  }
  const mark = (v: string) => {
    if (!picked) return '';
    return picked.ask.answers.find(a => a.v === v)?.right ? 'yes' : 'off';
  };
</script>

<svelte:window onkeydown={key} />

<div class={['dt', { calm: run.calm }]}>
  <div class="dtstage" bind:clientWidth={w} bind:clientHeight={h}>
    {#if w && h}<Road {song} {tick} {w} {h} top={74} />{/if}
    <div class="dttop">
      <span class="dtlives" role="img" aria-label="{now.lives} of {LIVES} lives left">{#each { length: LIVES } as _, i}<i class={{ gone: i >= now.lives }}></i>{/each}</span>
      <span class="dtrow"><b>{now.row}</b><small>in a row</small></span>
      <span class={['dtx', { fast: now.fast }]}>{now.fast ? 'Double time' : ''}<b>×{now.times}</b></span>
    </div>
    {#if picked}
      <p class="dtwhy"><b class={wrong ? 'b' : 'g'}>{wrong ? '✗' : '✓'} {picked.ask.short}</b><span>{@html picked.ask.why}</span></p>
    {:else if wrong}
      <p class="dtwhy"><b>{wrong.short}</b></p>
    {/if}
  </div>
  <div class="dtkeys">
    {#each buttons as b}
      <button
        class={mark(b.v)} style="--look:{b.look}" data-k="dthit" disabled={!!now.can?.length && !now.can.includes(b.v)}
        onpointerdown={() => play(b.v)} onclick={e => { if (!e.detail) play(b.v); }}>{b.t}</button>
    {/each}
    {#if picked}<button class="btn pri dtnext" data-k="dtnext" onclick={next}>{now.lives ? 'Next' : 'See how it went'}</button>{/if}
  </div>
  <div class="heard" role="status">{wrong?.short || (run.calm && now.next ? `${now.next.ask.lead} ${now.next.ask.text}` : '')}</div>
</div>
