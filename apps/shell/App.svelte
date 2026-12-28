<!-- The page: the header, one section for each tab of each game, and the cards, sheets and popups that open over them -->
<script lang="ts">
  import { parts } from '@casino/state';
  import { Toasts } from '@casino/ui';
  import Bar from './Bar.svelte';
  import Header from './Header.svelte';
  import PopupHost from './PopupHost.svelte';
  import PlayerCard from './PlayerCard.svelte';
  import StrategyCard from './StrategyCard.svelte';
  import Tour from './Tour.svelte';
  import UpdatePill from './UpdatePill.svelte';
  import Values from './settings/Values.svelte';
</script>

<div class="wrap">
<Header />
<parts.blackjack.Blackjack />
<parts.practice.Hands />
<parts.roulette.Roulette />
<parts.blackjack.SeatSheet />
<parts.roulette.Wheel />
<parts.practice.Quiz />
</div>
<Bar />
<div id="cdim"></div><div id="hang">
<StrategyCard />
<PlayerCard /></div>
<PopupHost />
<parts.shop.Shop />
<parts.history.History />
<Values />
<parts.blackjack.Tips />
<parts.roulette.Ring />
<Tour />
<UpdatePill />
<Toasts />
