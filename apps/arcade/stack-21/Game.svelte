<!-- Stack 21: five columns, the piece that falls, and what comes next. Drag it to a column, tap to drop it; the arrow keys and Space do the same -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { columnAt, height, lookFor, middle } from './look.ts';
  import Piece from './Piece.svelte';
  import type { Run } from '../run.svelte.ts';
  import type { Piece as Falling } from './stack.ts';
  import { foot, Play } from './play.ts';
  let { run }: { run: Run } = $props();
  const play = untrack(() => new Play(run)); // a run never changes hands
  const DRAG = 8; // how far a finger may stray and still tap
  let drawn = $state(0);
  let falls: HTMLElement | undefined = $state();
  const now = $derived.by(() => {
    drawn;
    const { s, look, at, gone } = play;
    if (!look) return null;
    return {
      look,
      at,
      gone: gone && { ...gone },
      panel: play.panel(),
      piece: s.next[0],
      after: s.next.slice(1),
      over: s.over,
      columns: s.columns.map((column, i) => ({ i, locked: column.locked, pieces: [...column.pieces], ...foot(column) })),
    };
  });

  /* The piece is moved by hand on every frame, and the rest is drawn only when something changes */
  function put() {
    if (falls && play.look) falls.style.transform = `translate(${middle(play.look, play.at)}px,${play.y}px)`;
  }
  function draw() {
    drawn++;
  }
  $effect(() => {
    if (now) put();
  });

  function well(node: HTMLElement) {
    const size = new ResizeObserver(() => {
      if (!node.clientWidth || !node.clientHeight) return;
      play.resize(lookFor(run.g, node.clientWidth, node.clientHeight));
      draw();
    });
    size.observe(node);
    let from: { x: number; id: number; moved: boolean } | null = null;
    const down = (e: PointerEvent) => {
      if (run.paused || from || (e.pointerType === 'mouse' && e.button)) return;
      from = { x: e.clientX, id: e.pointerId, moved: false };
      node.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!from || from.id !== e.pointerId || run.paused || !play.look) return;
      if (Math.abs(e.clientX - from.x) > DRAG) from.moved = true;
      if (!from.moved) return;
      const box = node.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width) * play.look.w;
      if (play.moveTo(columnAt(play.look, x))) draw();
    };
    const up = (e: PointerEvent) => {
      if (from?.id !== e.pointerId) return;
      const tap = !from.moved && e.type === 'pointerup' && !run.paused;
      from = null;
      if (tap) drop();
    };
    const key = (e: KeyboardEvent) => {
      if (run.paused || e.target instanceof HTMLButtonElement) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (play.step(e.key === 'ArrowLeft' ? -1 : 1)) draw();
      } else if (e.key === ' ' || e.key === 'ArrowDown') {
        if (!e.repeat) drop();
      } else return;
      e.preventDefault();
    };
    node.addEventListener('pointerdown', down);
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
    addEventListener('keydown', key);
    const stop = untrack(() => run.loop(dt => {
      if (play.tick(dt)) draw();
      else put();
    }));
    node.focus({ preventScroll: true });
    return () => {
      stop();
      size.disconnect();
      removeEventListener('keydown', key);
    };
  }
  function drop() {
    play.drop();
    draw();
  }
</script>

{#snippet lies(piece: Falling, at: number, i: number, state: string | false)}
  {#if now}
    <span class={['s21-at', state]} style="transform:translate({middle(now.look, at)}px,{height(now.look, i)}px);z-index:{run.g === 'bj' ? 20 - i : i}">
      <Piece of={piece} size={now.look.size} />
    </span>
  {/if}
{/snippet}

<div class={run.calm ? 's21 s21-calm' : 's21'}>
  <div class="s21-ask">
    <span class="s21-next">Next</span>
    {#each now?.after ?? [] as piece (piece.id)}<Piece of={piece} size={run.g === 'bj' ? 56 : 42} />{/each}
    <div class={now?.panel.ok === false ? 's21-say bad' : 's21-say'} role="status"><b>{now?.panel.title}</b><span>{now?.panel.text}</span></div>
  </div>
  <div class="s21-well" role="group" aria-label="Five columns" tabindex="-1" {@attach well}>
    {#if now}
      <div class="s21-line" style="top:{now.look.line}px"></div>
      {#each now.columns as c (c.i)}
        <div class={['s21-col', c.i === now.at && !now.over && 'on', c.locked && 'locked']} style="left:{c.i * now.look.col}px;width:{now.look.col}px">
          <div class="s21-foot" style="height:{now.look.h - now.look.floor}px"><b>{c.big}</b>{#if c.small}<small>{c.small}</small>{/if}</div>
        </div>
        {#each c.pieces as piece, i (piece.id)}
          {@render lies(piece, c.i, i, c.locked && 'locked')}
        {/each}
        {#if c.locked}<svg class="s21-lock" style="left:{middle(now.look, c.i)}px;top:{height(now.look, c.pieces.length - 1)}px" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 11V8a5 5 0 0 1 10 0v3" /><rect x="4.5" y="11" width="15" height="10" rx="2.5" />
        </svg>{/if}
      {/each}
      {#if now.gone}
        {#each now.gone.pieces as piece, i (piece.id)}
          {@render lies(piece, now.gone.at, i, 'gone')}
        {/each}
      {/if}
      {#if !now.over}<span class="s21-at falls" bind:this={falls}>{#key now.piece.id}<Piece of={now.piece} size={now.look.size} />{/key}</span>{/if}
    {/if}
  </div>
</div>
