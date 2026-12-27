<!-- Settings, on the back of the player card: one list. Each value lives in a hidden select (Values.svelte), and settings.ts acts when one changes -->
<script lang="ts">
  import Colours from './Colours.svelte';
  import Progress from './Progress.svelte';
  import Reminders from './Reminders.svelte';
  import Rules from './Rules.svelte';
  import Pick from './Pick.svelte';
  import Row from './Row.svelte';
  import Toggle from './Toggle.svelte';
  import { NAMES } from '../../../rules.js';
  let { on } = $props();
  const v = $derived(on.value), off = ['off', 'Off'], coach = 'Also on your strategy card';
  const ride = $derived({ ride: 'Winning bets stay, lost ones are swept', clear: 'Every bet comes off the table', auto: 'Your whole bet goes back on' }[v.s_ride]);
</script>

<div class="gh" data-sec="table">Table</div>
<div class="grp">
  <Pick {on} id="s_ride" name="After a hand or spin" of={[['ride', 'Let it ride'], ['clear', 'Clear'], ['auto', 'Auto rebet']]} about={ride} />
  <Row {on} k="rules" name="Blackjack rules" value="{(on.edge * 100).toFixed(2)}% edge"><Rules {v} /></Row>
  <!-- only how many: who sits where, and how well they play, is picked at the blackjack table -->
  <Row {on} k="bots" name="Other players" value={on.bots || 'None'}>
    <div class="srw">
      <div class="l"><b>How many</b></div>
      <div class="pls">{#each ['0', '1', '2', '3', '4'] as n}<button data-k="sv" data-v="s_nb|{n}" class={String(on.bots) === n ? 'on' : undefined}>{n}</button>{/each}</div>
    </div>
    <small class="setn">Tap a seat at the blackjack table to choose who plays.</small>
  </Row>
  <Pick {on} id="zr" name="When zero lands" of={[['1', 'Half back'], ['0', 'Lose all']]} about="Roulette: red/black, odd/even and high/low" />
  <Colours {on} />
</div>

<div class="gh" data-sec="coach">Coach</div>
<div class="grp">
  <Pick {on} id="s_lvl" name="Play mode" of={[['coach', 'Coach'], ['score', 'Score'], ['clean', 'Clean']]} about={coach} />
  <Pick {on} id="s_det" name="Hint detail" of={[['short', 'Short'], ['why', 'Why'], ['maths', 'Maths']]} about={coach} />
  <Pick {on} id="s_exp" name="Explain other players" of={[['all', 'Every move'], ['mistakes', 'Mistakes'], off]} about="Pause to show what they did" />
  <Pick {on} id="s_tiph" name="Tips hide after" of={[['10', '10s'], ['5', '5s'], ['2', '2s'], ['off', 'Never']]} about="Tap a tip, deal or spin to clear it sooner" />
</div>

<div class="gh" data-sec="feel">Feel</div>
<div class="grp">
  <Pick {on} id="s_anim" name="Animations" of={[['on', 'On'], ['fast', 'Fast'], off]} about="Tap the table or wheel to skip" />
  <Pick {on} id="s_snd" name="Sounds" of={[['on', 'On'], ['fallback', 'If no haptics'], off]} about="Cards, ball and winnings" />
  {#if on.music}<Toggle {v} id="s_mus" name="Career music" />{/if}
  <Toggle {v} id="s_hap" name="Haptics" />
  <Toggle {v} id="s_swp" name="Swipe gestures" />
  <Toggle {v} id="s_xmas" name="Seasonal effects" />
  {#if on.shake}<Toggle {v} id="s_xshk" name="Shake gestures" />{/if}
</div>
<div class="grp exp">
  <Toggle {v} id="s_xdrop" name="Tap to drop the ball" moves isNew />
  <Toggle {v} id="s_xrev" name="Tap to turn the card" moves isNew />
  <Toggle {v} id="s_xcol" name="Tap to collect coins" isNew />
</div>

<div class="gh" data-sec="you">You</div>
<div class="grp">
  <Pick {on} id="dgoal" k="dgoal" name="Daily goal" of={[['10', '10'], ['20', '20'], ['40', '40']]} value={String(on.goal)} about="Right answers a day to keep your streak. The warm-up counts too." />
  <Row {on} k="name" name="Table name" value={on.name || 'None'}>
    <div class="op">
      <small>What friends will see at a shared table</small>
      <div class="pls nms">{#each NAMES as n}<button data-k="mename" data-v={n} class={n === on.name ? 'on' : undefined}>{n}</button>{/each}</div>
    </div>
  </Row>
  <Reminders on={on.reminders} />
  <Progress ask={on.ask} code={on.code} />
</div>
