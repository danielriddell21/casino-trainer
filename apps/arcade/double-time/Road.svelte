<!-- The road of Double Time, as wide and high as it is given: its beat lines, the questions on it, and the line they meet, which pulses with the beat -->
<script lang="ts">
  import type { Ask } from '../ask.ts';
  import Cards from '../Cards.svelte';
  import { doubled, near, type Note, place, type Song } from './song.ts';
  /* tick changes with every frame, as the song itself is plain data. top: how much is kept free above the road */
  let { song, tick, w, h, top = 0 }: { song: Song<Ask>; tick: number; w: number; h: number; top?: number } = $props();

  const FAR = 0.25; // how near the far end is
  const CARD = 148; // a question's own width at size 1
  const HIGH = 88;
  const GRADES: Record<string, string> = { perfect: 'Perfect', good: 'Good', right: 'Right', wrong: '✗', missed: 'Too slow' };

  const size = $derived(Math.min(1.12, (w * 0.5) / CARD, (h - top) / 3.6 / HIGH));
  const half = $derived(Math.min(w * 0.46, size * CARD * 0.78 * 1.4)); // half the road, at the line
  const line = $derived(h - (HIGH * size) / 2 - 8);
  const sky = $derived(top - ((line - top) * FAR) / (1 - FAR) + HIGH * size * FAR); // where the road would end if it went on for ever
  const y = (at: number) => sky + (line - sky) * at;
  const edge = (at: number, side: number) => `${(w / 2 + side * half * at).toFixed(1)} ${y(at).toFixed(1)}`;

  const now = $derived.by(() => {
    void tick;
    const beat = song.at % 1;
    let bars = '';
    for (let b = Math.ceil(song.at); b < song.at + song.look; b++) bars += `M${edge(near(song, b), -1)}L${edge(near(song, b), 1)}`;
    return { bars, pulse: song.still ? 0.3 : (1 - beat) ** 2, fast: doubled(song), notes: song.notes.map(put) };
  });

  function put(note: Note<Ask>) {
    const at = place(song, note);
    const since = note.over === undefined ? 0 : song.at - note.over;
    const shown = Math.min(1, Math.max(0, (at - FAR) * 14)) * Math.max(0, 1 - since * 1.4);
    return { note, grade: note.grade, shown, at, y: y(at) - since * 14, size: size * at * (1 + since * 0.2), word: Math.max(0, 1.3 - since) };
  }
</script>

<div class={['dtroad', { fast: now.fast }]} aria-hidden="true">
  <svg width={w} height={h}>
    <path class="dtway" d="M{edge(FAR, -1)}L{edge(FAR, 1)}L{edge(1.3, 1)}L{edge(1.3, -1)}Z" />
    <path class="dtbar" d={now.bars} />
    <path class="dtedge" d="M{edge(FAR, -1)}L{edge(1.3, -1)}M{edge(FAR, 1)}L{edge(1.3, 1)}" />
    <path class="dtglow" d="M{edge(1, -1)}L{edge(1, 1)}" style="opacity:{now.pulse * 0.6}" />
    <path class="dtline" d="M{edge(1, -1)}L{edge(1, 1)}" />
  </svg>
  {#each now.notes.toReversed() as n (n.note.id)}
    {const q = $derived(n.note.ask)}
    <div class={['dtq', n.grade && (n.grade === 'wrong' || n.grade === 'missed' ? 'bad' : 'yes')]} style="opacity:{n.shown};transform:translate({w / 2 - 74}px,{n.y - 44}px) scale({n.size})">
      {#if q.up}<Cards cards={q.cards} high={54} /><small>v</small><Cards cards={[q.up]} high={54} />{:else}<b class={{ long: q.lead.length > 9 }}>{q.lead}</b>{/if}
    </div>
    {#if n.grade && !song.still}
      <b class="dtsays {n.grade}" style="opacity:{Math.min(1, n.word * 2)};transform:translate(-50%,{n.y - HIGH * n.at * size * 0.5 - 34}px)">{GRADES[n.grade]}</b>
    {/if}
  {/each}
</div>
