<!-- One map: the land, the way so far, and the casinos as buttons -->
<script lang="ts">
  import { LOCK, PLANE, TICK } from './art.ts';
  import { mapNow, maps } from './map.ts';
  import Stars from './Stars.svelte';
  let { uk }: { uk: boolean } = $props();
  const on = $derived((maps.now, mapNow(uk)));
</script>

<svg class="geo far" viewBox={on.box} preserveAspectRatio="none" aria-hidden="true">
  <path d={on.far} fill="#1d6a4c" stroke="#0a3b3a" stroke-width={1.2 / on.s} />
</svg>
<svg class="geo" viewBox={on.box} preserveAspectRatio="none" aria-hidden="true">
  {#each on.near as d}
    <path {d} fill="#07302c" transform="translate({2.5 / on.s} {4 / on.s})" />
    <path {d} fill="#2f8f60" stroke="#8fe0ae" stroke-width={1.4 / on.s} stroke-linejoin="round" />
  {/each}
</svg>
<svg class="geo" aria-hidden="true">
  {#each on.roads as d}<path {d} fill="none" stroke="#e0bf63" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9" opacity="1" />{/each}
  {#each on.flights as d}<path {d} fill="none" stroke="#e0bf63" stroke-width="3" stroke-dasharray="7 7" opacity="1" />{/each}
  {#if on.next}<path d={on.next.d} stroke="#e0bf63" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9" opacity=".6" />{/if}
</svg>
{#each on.pins as p (p.i)}
  <button class="pin {p.look}" style="left:{p.x}px;top:{p.y}px" data-a="venue" data-v={p.i} aria-label={p.label}>
    {#if p.st === 'done'}{@html TICK}{:else if p.st === 'now'}<b style="font-size:20px">{p.i + 1}</b>{:else}{@html LOCK}{/if}
    <span class={p.side}>
      {p.name}{#if p.st === 'lock'}<span class="st" style="color:#cbd8cd;letter-spacing:0">{p.min} min</span>{:else}<Stars n={p.stars} />{/if}
    </span>
  </button>
{/each}
{#if on.next}<span class="qm" style="left:{on.next.x}px;top:{on.next.y}px" role="img" aria-label="Next stop, unknown">?</span>{/if}
{#if on.london}
  {const [x, y] = $derived(on.london)}
  <svg style="position:absolute;left:{x - 6}px;top:{y - 6}px" width="12" height="12" aria-hidden="true">
    <circle cx="6" cy="6" r="5" fill="#e0bf63" stroke="#2a1f05" />
  </svg>
  <span style="position:absolute;left:{x - 10}px;top:{y - 22}px;transform:translateX(-100%);font-weight:800;font-size:13px;text-shadow:0 1px 3px #021">London</span>
{/if}
{#if on.plane}
  <div id="pl" style="left:{on.plane.x}px;top:{on.plane.y}px;transform:rotate({on.plane.turn}deg);{on.plane.small ? 'width:30px;height:30px;margin:-15px 0 0 -15px' : ''}">{@html PLANE}</div>
{/if}
