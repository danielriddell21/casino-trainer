<!-- The page: the header, one section for each tab of each game, and the cards, sheets and popups that open over them -->
<script lang="ts">
  import History from './history/History.svelte';
  import Shop from './shop/Shop.svelte';
  import Hands from './practice/Hands.svelte';
  import Quiz from './practice/Quiz.svelte';
  import Blackjack from './blackjack/Blackjack.svelte';
  import SeatSheet from './blackjack/SeatSheet.svelte';
  import Tips from './blackjack/Tips.svelte';
  import Ring from './roulette/Ring.svelte';
  import Roulette from './roulette/Roulette.svelte';
  import Wheel from './roulette/Wheel.svelte';
  import PopupHost from './shell/PopupHost.svelte';
  import PlayerCard from './shell/PlayerCard.svelte';
  import StrategyCard from './shell/StrategyCard.svelte';
  import Values from './shell/settings/Values.svelte';
</script>

<div class="wrap">
<div class="top">
  <div class="seg" role="group" aria-label="Game"><button id="g_bj" data-k="game" data-v="bj" aria-pressed="true">♠ Blackjack</button><button id="g_rl" data-k="game" data-v="rl" aria-pressed="false">◎ Roulette</button></div>
  <button class="wal" id="wal" data-k="prof" aria-label="Your player card"><small id="walt">♠ Rookie</small><b id="walv">£200</b></button><button id="scard" data-k="scard" aria-label="Strategy card"><span class="mini"><i class="kH"></i><i class="kH"></i><i class="kS"></i><i class="kD"></i><i class="kH"></i><i class="kS"></i><i class="kS"></i><i class="kD"></i><i class="kH"></i><i class="kD"></i><i class="kS"></i><i class="kS"></i><i class="kH"></i><i class="kH"></i><i class="kD"></i></span>?</button>
  <svg id="hold" viewBox="-120 -120 240 240" aria-hidden="true"><defs><radialGradient id="holdg" cx=".44" cy=".56" r=".575"><stop stop-color="#a5343b"/><stop offset=".7" stop-color="#7f1f28"/><stop offset="1" stop-color="#571119"/></radialGradient></defs><circle r="120" fill="url(#holdg)"/><path fill="#efe6d2" d="M117.8 16.6A119 119 0 0 1 110.5 44.1L95.7 38.2A103 103 0 0 0 102.0 14.3ZM93.8 73.3A119 119 0 0 1 73.7 93.5L63.8 80.9A103 103 0 0 0 81.2 63.4ZM44.6 110.3A119 119 0 0 1 17.1 117.8L14.8 101.9A103 103 0 0 0 38.6 95.5ZM-16.6 117.8A119 119 0 0 1 -44.1 110.5L-38.2 95.7A103 103 0 0 0 -14.3 102.0ZM-73.3 93.8A119 119 0 0 1 -93.5 73.7L-80.9 63.8A103 103 0 0 0 -63.4 81.2ZM-110.3 44.6A119 119 0 0 1 -117.8 17.1L-101.9 14.8A103 103 0 0 0 -95.5 38.6Z"/><circle r="119.2" fill="none" stroke="#ffb9ad" stroke-opacity=".55" stroke-width="1.2"/><circle r="102" fill="#6d1a22" stroke="#000" stroke-opacity=".4" stroke-width="2.4"/><circle r="100" fill="none" stroke="#e2bd6a" stroke-width="1.2"/><g fill="#e2bd6a" font-family="Georgia,serif" font-size="14" text-anchor="middle"><text y="94">♠</text><text y="94" transform="rotate(45)">♥</text><text y="94" transform="rotate(-45)">♦</text></g></svg>
</div>
<Blackjack />
<Hands />
<Roulette />
<SeatSheet />
<Wheel />
<Quiz />
</div>
<nav class="nav" role="tablist"><div><button id="v_play" role="tab" data-k="view" data-v="play"><i></i>Play</button><button id="v_prac" role="tab" data-k="view" data-v="prac"><i></i>Practice</button><button id="v_hist" role="tab" data-k="view" data-v="hist"><i></i>History</button><span id="cbar" aria-hidden="true"><span id="cchip"></span><b>Play</b><b>Practice</b><b>History</b></span></div></nav>
<div id="cdim"></div><div id="hang">
<StrategyCard />
<PlayerCard /></div>
<PopupHost />
<Shop />
<History />
<Values />
<Tips />
<Ring />
