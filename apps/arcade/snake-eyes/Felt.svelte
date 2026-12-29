<!-- The felt of Snake Eyes: what there is to eat, and the player's chip pulling its tail of chips -->
<script lang="ts">
  import { snakeBall, snakeInk, type SnakeLook } from './view.ts';
  let { look }: { look: SnakeLook } = $props();
  const COLOUR: Record<number, string> = { 2: '#7a45b5', 5: '#c62835', 10: '#2b5fd0', 25: '#1b1b1f' };
  const EDGES = [0, 45, 90, 135, 180, 225, 270, 315];
</script>

{#snippet edge(r: number)}{#each EDGES as turn}<rect x={-r * 0.13} y={-r} width={r * 0.26} height={r * 0.24} fill="#fff" transform="rotate({turn})" />{/each}{/snippet}

<svg class="snk-felt" viewBox="-8 -8 {look.wide + 16} {look.tall + 16}" aria-hidden="true">
  <defs>
    <pattern id="snk-squares" width="80" height="80" patternUnits="userSpaceOnUse">
      <rect width="80" height="80" fill="#1e6d48" />
      <path d="M40 0h40v40h-40zM0 40h40v40h-40z" fill="#1a6242" />
    </pattern>
  </defs>
  <rect x="-8" y="-8" width={look.wide + 16} height={look.tall + 16} rx="14" fill="#4a2417" />
  <rect width={look.wide} height={look.tall} fill="url(#snk-squares)" />
  {#each look.food as { food, x, y } (food.id)}
    <g class="snk-food" transform="translate({x} {y})">
      {#if food.card}
        <rect x="-13.5" y="-19" width="27" height="38" rx="3.5" fill="#fffdf6" stroke="#0003" />
        <text y="2" font-size="15.5" fill={snakeInk(food)}>{food.card.r}</text>
        <text y="14.5" font-size="11.5" fill={snakeInk(food)}>{food.card.s}</text>
      {:else}
        <circle r="16" fill={snakeBall(food.n as number)} stroke="#f4efe1" stroke-width="2" />
        <text y="5.3" font-size="15.5" fill="#f4efe1">{food.n}</text>
      {/if}
    </g>
  {/each}
  <path d={look.line} fill="none" stroke="#7f1f28" stroke-width="26" stroke-linejoin="round" stroke-linecap="round" />
  {#each look.chips as chip, i (i)}
    <g transform="translate({chip.x} {chip.y})">
      <circle r="15" fill={COLOUR[chip.worth]} stroke="#0006" />
      {@render edge(15)}
      <circle r="10" fill={COLOUR[chip.worth]} stroke="#fff8" />
      <text y="3.9" font-size="10" fill="#fff">£{chip.worth}</text>
    </g>
  {/each}
  <g transform="translate({look.head[0]} {look.head[1]})">
    <circle r="20" fill="#c62835" stroke="#4d0c14" stroke-width="1.3" />
    {@render edge(20)}
    <circle r="13" fill="#f7efe1" />
    {#if look.dizzy}
      <path d="M-7 -6l5 5m0 -5l-5 5M2 -6l5 5m0 -5l-5 5" fill="none" stroke="#1b1b1f" stroke-width="1.8" stroke-linecap="round" />
      <ellipse cy="6" rx="3" ry="3.5" fill="#1b1b1f" />
    {:else}
      <circle cx="-4.7" cy="-3.6" r="3.6" fill="#1b1b1f" /><circle cx="4.7" cy="-3.6" r="3.6" fill="#1b1b1f" />
      <circle cx="-3.6" cy="-4.7" r="1.25" fill="#fff" /><circle cx="5.7" cy="-4.7" r="1.25" fill="#fff" />
      <path d="M-4 4.200Q0 7.800 4 4.2" fill="none" stroke="#1b1b1f" stroke-width="1.8" stroke-linecap="round" />
    {/if}
  </g>
</svg>
