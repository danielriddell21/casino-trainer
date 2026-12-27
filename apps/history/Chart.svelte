<!-- One 30-day chart. chart() in history.ts works out where everything goes -->
<script lang="ts">
  import type { ChartShapes } from './history.ts';
  let { of }: { of: ChartShapes } = $props();
</script>

<svg viewBox="0 0 {of.w} {of.h}" role="img" aria-label="By day, last 30 days">
  {#if of.zero}<path d={of.zero} stroke="rgba(255,255,255,.28)" />{/if}
  {#each of.scale as s}
    <path d={s.d} stroke="rgba(255,255,255,.16)" /><text x="0" y={s.y}>{s.t}</text>
  {/each}
  {#each of.bars as b}
    <rect class={b.old ? 'q' : undefined} x={b.x} y={b.y} width={b.w} height={b.h} rx={b.r} fill={b.fill} />
  {/each}
  {#each of.lines as l}
    <path class={l.old ? 'o' : undefined} d={l.d} fill="none" stroke="var(--gold)" stroke-width="2" stroke-linejoin="round" />
  {/each}
  {#each of.points as p}
    <circle
      cx={p.x}
      cy={p.y}
      r="2.6"
      fill={p.old ? '#12301f' : 'var(--gold)'}
      stroke={p.old ? 'var(--gold)' : undefined}
      stroke-width={p.old ? 1.4 : undefined}
    />
  {/each}
  {#each of.notes as t}
    <text class="v" x={t.x} y={t.y} text-anchor="middle">{t.t}</text>
  {/each}
  {#each of.days as t}
    <text x={t.x} y={t.y} text-anchor={t.a}>{t.t}</text>
  {/each}
</svg>
