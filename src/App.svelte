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
  import Bar from './shell/Bar.svelte';
  import Header from './shell/Header.svelte';
  import PopupHost from './shell/PopupHost.svelte';
  import PlayerCard from './shell/PlayerCard.svelte';
  import StrategyCard from './shell/StrategyCard.svelte';
  import Tour from './shell/Tour.svelte';
  import Toasts from './shared/ui/Toasts.svelte';
  import Values from './shell/settings/Values.svelte';
</script>

<div class="wrap">
<Header />
<Blackjack />
<Hands />
<Roulette />
<SeatSheet />
<Wheel />
<Quiz />
</div>
<Bar />
<div id="cdim"></div><div id="hang">
<StrategyCard />
<PlayerCard /></div>
<PopupHost />
<Shop />
<History />
<Values />
<Tips />
<Ring />
<Tour />
<Toasts />
