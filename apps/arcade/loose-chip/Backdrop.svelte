<!-- The night outside: the moon, hills shaped like suits, bushes and the carpet. Each row repeats, so it can slide for ever -->
<script lang="ts">
  const { hills, bushes, floor, width, height, ground }: Record<'hills' | 'bushes' | 'floor' | 'width' | 'height' | 'ground', number> = $props();
  const suits: [x: number, suit: string, size: number, down: number][] = [
    [90, '♠', 300, 20],
    [330, '♣', 340, 40],
    [545, '♠', 260, 10],
  ];
  const under = $derived(height - ground);
</script>

<svg class="lc-moon" style:left="{width * 0.8 - 40}px" style:top="{height * 0.32 - 40}px" viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
  <circle cx="40" cy="40" r="40" fill="#f1dd9a" opacity=".9" />
</svg>
<svg class="lc-row" style:transform="translate3d({hills}px,0,0)" width={width + 1280} height={ground} aria-hidden="true">
  <defs>
    <pattern id="lc-hills" width="640" height={ground} patternUnits="userSpaceOnUse">
      {#each suits as [x, suit, size, down] (x)}
        <text {x} y={ground + down} font-size={size} fill="#14504a" text-anchor="middle">{suit}</text>
      {/each}
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#lc-hills)" />
</svg>
<svg class="lc-row" style:transform="translate3d({bushes}px,0,0)" width={width + 300} height={ground} aria-hidden="true">
  <defs>
    <pattern id="lc-bushes" width="150" height={ground} patternUnits="userSpaceOnUse">
      {#each [0, 150] as x (x)}
        <ellipse cx={x} cy={ground + 30} rx="120" ry="74" fill="#1b6a50" />
      {/each}
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#lc-bushes)" />
</svg>
<svg class="lc-row lc-floor" style:top="{ground}px" style:transform="translate3d({floor}px,0,0)" width={width + 88} height={under} aria-hidden="true">
  <defs>
    <pattern id="lc-carpet" width="44" height="80" y="24" patternUnits="userSpaceOnUse">
      <path d="M11 0l9 10-9 10-9-10zM33 40l9 10-9 10-9-10z" fill="#5d2f1f" />
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="#4a2417" />
  <rect width="100%" height="100%" fill="url(#lc-carpet)" />
  <rect width="100%" height="14" fill="#1f7a52" />
  <rect y="14" width="100%" height="4" fill="#e0bf63" />
</svg>
