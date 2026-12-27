<!-- What a tapped seat opens: who could sit there, or the player who does, with the felt for betting behind them -->
<script module lang="ts">
  import { Buttons, Cards, ChipPicker, Colour, Label, Manager, Stack } from '@casino/ui';

  import type { SeatBet, SeatCard, SeatHand } from './blackjack.ts';

  interface Free { at: number; bots: { k: string; name: string; about: string }[]; friends: boolean }
  interface Player { who: SeatCard; bet: SeatBet | null; hand: SeatHand | null }

  export { free, player };
</script>

{#snippet add(k: string, v: string | undefined, name: string, about: string)}
  <button class="srw" data-k={k} data-v={v}><Label {name} {about} /><span class="val">+</span></button>
{/snippet}

{#snippet free({ at, bots, friends }: Free)}
  <div class="hd">Who sits here?</div>
  <div class="grp seatwho">{#each bots as b}{@render add('seatset', `${at}|${b.k}`, b.name, b.about)}{/each}</div>
  {#if friends}
    <div class="hd" style="margin-top:14px">Or a friend</div>
    <div class="grp seatwho">
      {@render add('frhost', undefined, 'Host a table', 'You get a code to share')}
      {@render add('frjoin', undefined, 'Join with a code', "Sit at a friend's table")}
    </div>
    <p class="note">The table gets your Table name, look, pins, bets and pot. Friends see all but the pot.</p>
  {/if}
  <Buttons of={[{ t: 'Cancel', k: 'spclose' }]} top={10} />
{/snippet}

{#snippet card(c: SeatCard)}
  <div class="pv pcv{c.frame === 'none' ? ' dk' : ''}{c.art === 'plain' ? '' : ' artd'}" data-sframe={c.frame} data-sart={c.art}>
    {#if c.art === 'plain'}<Manager px={190} who={c.manager} />{/if}
    <div class="pvt">
      <span><Colour of={c.colour} />{c.is}</span>
      {#if c.remove}<button data-k="seatset" data-v={c.remove}>Remove</button>{/if}
    </div>
    {#if c.pins.length}
      <div class="pnr">
        {#each c.pins as p, i}
          <button class="pin got{p[3]}" data-k="spin" data-v={i} aria-label={p[1]} aria-pressed={i === c.open}>{@html p[0]}</button>
        {/each}
      </div>
    {/if}
    <b class="pvn">{c.name}</b>
    <div class="pvs">{c.line}{#if c.about}<i>{c.about}</i>{/if}</div>
  </div>
{/snippet}

{#snippet betting(b: SeatBet)}
  <div class="bhf">
    {#each b.spots as s}
      <button class="spot {s.main ? 'mn' : 'sm'}" data-k="bhspot" data-v={s.k} aria-label="{s.t}, £{s.a}">
        <span class="sl">{s.t}</span><Stack list={s.list} size={s.main ? 38 : 30} />
      </button>
    {/each}
  </div>
  <p class={b.wrong ? 'bhn b' : 'bhn'}>{#if b.wrong}{b.wrong}{:else}<b>{b.name} plays, you win or lose with them.</b>{' '}{b.about}{/if}</p>
  <div class="bhr">
    <span>Behind {b.name}<b>£{b.total}</b></span>
    <div class="chips"><ChipPicker of={b.chips} k="bhchip" pressed /></div>
  </div>
  <div class="bhb">
    <button class="btn" data-k="bhundo" disabled={!b.undo}>Undo</button>
    <button class="btn" data-k="bhclr" disabled={!b.total}>Clear</button>
    <button class="btn pri" data-k="bhdone">Done</button>
  </div>
{/snippet}

{#snippet playing(h: SeatHand)}
  <div class="bhf">
    {#each h.hands as x}
      <div>
        <div class="cards" style="--cw:{h.width}px"><Cards of={x.cards} bare /></div>
        {x.text}{#if x.res}{' · '}<b class={x.look}>{x.res}</b>{/if}
      </div>
    {:else}
      <span>{h.waiting}</span>
    {/each}
  </div>
  <p class="bhn">{#each h.lines as l, i}{#if i}<br />{/if}{@html l}{/each}</p>
  <Buttons of={h.again ? [{ t: 'Close', k: 'spclose' }, { t: 'Bet behind', k: 'bhnew', pri: true }] : [{ t: 'Close', k: 'spclose' }]} top={8} />
{/snippet}

{#snippet player({ who, bet, hand }: Player)}
  <div class={bet || hand ? 'pcs' : 'pcs one'}>
    {@render card(who)}
    <div class="pcb">
      {#if bet}{@render betting(bet)}{:else if hand}{@render playing(hand)}{:else}<Buttons of={[{ t: 'Close', k: 'spclose' }]} />{/if}
    </div>
  </div>
{/snippet}
