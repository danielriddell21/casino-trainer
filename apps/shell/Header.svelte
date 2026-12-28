<!-- The header: the game switch, the pot, which pulls down the player card, and the ?, which pulls down the strategy card.
  #hold is the big chip both cards hang behind -->
<script lang="ts">
  import { club, shTitle } from './nav.ts';
  import { update } from './update.svelte.ts';
  /* the pale stripes round the big chip's edge */
  const EDGE = [
    'M117.8 16.6A119 119 0 0 1 110.5 44.1L95.7 38.2A103 103 0 0 0 102.0 14.3Z',
    'M93.8 73.3A119 119 0 0 1 73.7 93.5L63.8 80.9A103 103 0 0 0 81.2 63.4Z',
    'M44.6 110.3A119 119 0 0 1 17.1 117.8L14.8 101.9A103 103 0 0 0 38.6 95.5Z',
    'M-16.6 117.8A119 119 0 0 1 -44.1 110.5L-38.2 95.7A103 103 0 0 0 -14.3 102.0Z',
    'M-73.3 93.8A119 119 0 0 1 -93.5 73.7L-80.9 63.8A103 103 0 0 0 -63.4 81.2Z',
    'M-110.3 44.6A119 119 0 0 1 -117.8 17.1L-101.9 14.8A103 103 0 0 0 -95.5 38.6Z',
  ].join('');
  const title = $derived((club.now, shTitle()));
  const dot = $derived(update.ready && !update.pill);
</script>

<div class="top">
  <div class="seg" role="group" aria-label="Game">
    <button id="g_bj" data-k="game" data-v="bj" aria-pressed="true">♠ Blackjack</button>
    <button id="g_rl" data-k="game" data-v="rl" aria-pressed="false">◎ Roulette</button>
  </div>
  <button class="wal" id="wal" data-k="prof" aria-label="Your player card{dot ? ', new version ready' : ''}"><small id="walt">♠ {title}</small><b id="walv">£200</b>
    {#if dot}<i class="updot"></i>{/if}</button>
  <button id="scard" data-k="scard" aria-label="Strategy card">
    <span class="mini">{#each 'HHSDHSSDHDSSHHD' as k}<i class="k{k}"></i>{/each}</span>?</button>
  <svg id="hold" viewBox="-120 -120 240 240" aria-hidden="true">
    <defs>
      <radialGradient id="holdg" cx=".44" cy=".56" r=".575">
        <stop stop-color="#a5343b"/>
        <stop offset=".7" stop-color="#7f1f28"/>
        <stop offset="1" stop-color="#571119"/>
      </radialGradient>
    </defs>
    <circle r="120" fill="url(#holdg)"/>
    <path fill="#efe6d2" d={EDGE}/>
    <circle r="119.2" fill="none" stroke="#ffb9ad" stroke-opacity=".55" stroke-width="1.2"/>
    <circle r="102" fill="#6d1a22" stroke="#000" stroke-opacity=".4" stroke-width="2.4"/>
    <circle r="100" fill="none" stroke="#e2bd6a" stroke-width="1.2"/>
    <g fill="#e2bd6a" font-family="Georgia,serif" font-size="14" text-anchor="middle">
      <text y="94">♠</text>
      <text y="94" transform="rotate(45)">♥</text>
      <text y="94" transform="rotate(-45)">♦</text>
    </g>
  </svg>
</div>
