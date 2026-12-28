<!-- Career mode's place on the player card: the line that opens it, the shelf of trophies, and the side with all of them -->
<script module lang="ts">
  import { KEEP, kp, seal } from './art.ts';
  import { more, secretsLeft } from './progress.ts';

  /* the line that opens career mode. seal: whose letter it is */
  interface Line {
    title: string;
    text: string;
    stars: number;
    seal: number;
  }
  /* the side with the trophies. part: which piece of it to draw. i: the one picked. left: the secret ones still to win. share: how far the picked one is, 0 to 1 */
  interface Case {
    part: string;
    i: number;
    won: number[];
    left: number[];
    line: Line;
    name: string;
    tell: string;
    share: number | null;
  }

  export { onCard, trophies };
</script>

{#snippet open({ title, text, stars, seal: from }: Line)}
  <button class="cgc" aria-label="Open career mode">
    {#if !stars}{@html seal(from, 34)}{/if}<span><strong>{title}</strong><small>{text}</small></span>{#if stars}<b>★ {stars}</b>{/if}
  </button>
{/snippet}

{#snippet onCard({ line, won }: { line: Line; won: number[] })}
  <div class="pcar">
    {@render open(line)}
    {#if won.length}
      <button class={['tsh', won.length > 7 && 'm']} data-k="pcs" data-v="t" aria-label="Your trophies">
        {#each won as i}<i>{@html kp(i, 34)}</i>{/each}{#if more() || secretsLeft().length}<span>?</span>{/if}
      </button>
    {/if}
  </div>
{/snippet}

{#snippet trophies({ part, i, won, left, line, name, tell, share }: Case)}
  {#if part === 'all'}
    <div class={['tcase', won.length + left.length + +more() > 8 && 'm']}>
      {#each won as j}
        <button data-k="pcp" data-v={j} class={j === i ? 'sel' : undefined} aria-label={KEEP[j][0]}>{@html kp(j, 58)}</button>
      {/each}
      {#if more()}<span>?</span>{/if}
      {#each left as j}
        <button data-k="pcp" data-v={j} class={['left', j === i && 'sel']} aria-label="{KEEP[j][0]}, still to win">{@html kp(j, 58)}</button>
      {/each}
    </div>
  {:else if part === 'about'}
    <b>{name}</b><p>{tell}</p>{#if share !== null}<div class="pcbar"><i style="width:{Math.round(share * 100)}%"></i></div>{/if}
  {:else}
    {@render open(line)}
  {/if}
{/snippet}
