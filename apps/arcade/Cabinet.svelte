<!-- A machine on the floor: lit and playing by itself, or under a dust sheet with its name on a tag -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  let { name = '', colour, open = false, children }: { name?: string; colour?: string; open?: boolean; children?: Snippet } = $props();
  const FOLDS = ['M-70 -404Q-90 -200 -78 -8', 'M-22 -412Q-34 -180 -24 -8', 'M34 -412Q46 -210 38 -8', 'M80 -400Q92 -200 88 -8'];
</script>

<div class={['arcab', !open && 'shut']}>
  <svg viewBox="-124 -414 248 424" aria-hidden="true">
    <ellipse cy="0" rx="122" ry="9" fill="#0007" />
    {#if open}
      <path d="M-104 0V-330Q-104 -396 -84 -404H84Q104 -396 104 -330V0Z" fill={colour} stroke="#e0bf63" stroke-width="4" />
      <rect x="-96" y="-394" width="192" height="58" rx="12" fill="#e0bf63" />
      <text y="-357" text-anchor="middle">{name}</text>
      <rect x="-94" y="-302" width="188" height="188" rx="10" fill="#050c08" />
      <path d="M-104 -108H104L116 -66H-116Z" fill="#2b1a12" stroke="#e0bf63" stroke-width="3" />
      <rect x="-68" y="-90" width="4" height="14" fill="#111" /><circle cx="-66" cy="-92" r="9" fill="#c62835" />
      {#each ['#8fcf9d', '#ee8f82', '#f2cf66'] as c, i}<circle cx={-10 + i * 30} cy="-86" r="8" fill={c} stroke="#0006" stroke-width="2" />{/each}
      <rect x="-40" y="-46" width="80" height="32" rx="6" fill="#0005" /><rect x="-3" y="-40" width="6" height="20" rx="3" fill="#e0bf63" />
    {:else}
      <path d="M-116 0Q-122 -200 -112 -372Q-100 -412 -60 -410Q0 -424 60 -410Q102 -412 112 -372Q122 -200 116 0Q100 -12 84 0Q66 -14 48 0Q30 -12 12 0
        Q-8 -14 -28 0Q-48 -12 -66 0Q-90 -14 -116 0Z" fill="#cfc8b4" />
      <g fill="none" stroke="#a79f88" stroke-width="6" stroke-linecap="round" opacity=".7">
        {#each FOLDS as d}<path {d} />{/each}<path d="M-112 -372Q-60 -340 0 -372Q60 -340 112 -372" />
      </g>
      {#if name}<rect x="-84" y="-270" width="168" height="52" rx="8" fill="#fffdf6" stroke="#8a6413" stroke-width="2" /><text y="-237" class="ink" text-anchor="middle">{name}</text>{/if}
    {/if}
  </svg>
  {#if open && children}<div class="arscr">{@render children()}</div>{/if}
</div>
