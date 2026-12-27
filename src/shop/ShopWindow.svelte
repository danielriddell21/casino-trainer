<!-- The window: a small table (or card, wheel, manager) dressed in what is picked, over what you wear. `eq` is all of it, `show` the kind of scene, `h` its height -->
<script lang="ts">
  import { FMD, fmOpen } from '../shared/floor-managers.ts';
  import { gbp } from '../shared/core.ts';
  import { app } from '../shared/state.svelte.ts';
  import Card from '../shared/ui/Card.svelte';
  import Manager from '../shared/ui/Manager.svelte';
  import PracticeCoin from '../shared/ui/PracticeCoin.svelte';
  import ShopWheel from './ShopWheel.svelte';
  import { blCss, dressed, shChart, shIt, showCard } from './shop.ts';
  let { of } = $props();
  const { show, eq, h } = $derived(of);
  const known = $derived(fmOpen(eq.fm)), wide = $derived(h >= 200), px = $derived(Math.round(Math.min(300, h * (wide ? 0.8 : 0.72))));
  const cards = $derived(`--cw:${Math.round(h * (show === 'cards' ? 0.3 : 0.24))}px`), tier = $derived(eq.frame === 'none' ? 'House' : shIt('frame', eq.frame)[1]), title = $derived(shIt('title', eq.title)[1]);
</script>

{#snippet dealer()}
  <div class="cards" style={cards}><Card face={showCard('9', '♣')} /><div class="card back"></div></div>
{/snippet}

<div class="pv" {...dressed(eq)} style="width:100%;height:100%">
  <div class="tbl">
    <div class="shs">
      {#if show === 'cards'}
        {@render dealer()}
        <div class="cards" style={cards}><Card face={showCard('A', '♠')} /><Card face={showCard('K', '♥')} /><Card face={showCard('Q', '♦')} /></div>
      {:else if show === 'table'}
        {@render dealer()}
        <div class="bt">
          <div class="cards hnd" style={cards}><Card face={showCard('A', '♠')} /><Card face={showCard('K', '♥')} /></div>
          <div class="spt"><div class="stk1"><span class="chip c25" style="top:8px">£25</span><span class="chip c5" style="top:3px">£5</span><span class="chip c2" style="top:-2px">£2</span></div></div>
        </div>
      {:else if show === 'chips'}
        <div class="shfan">{#each [2, 5, 10, 25, 100] as c}<span class="chip c{c}">£{c}</span>{/each}</div>
        <div class="shcn">{#each [0.25, 0.5, 1, 2] as amount}<PracticeCoin {amount} />{/each}</div>
      {:else if show === 'wheel' || show === 'ball'}
        <ShopWheel wheel={eq.wheel} ball={eq.ball} big />
        {#if show === 'ball'}<span class="shb shbb" style={blCss(eq.ball)}>{#if eq.ball === 'eight'}<b>8</b>{/if}</span>{/if}
      {:else if show === 'look'}
        {const chart = $derived(shChart())}
        <div class="lkc big">Pairs<table><tbody>
          <tr><th></th>{#each chart.up as u}<th>{u}</th>{/each}</tr>
          {#each chart.rows as row}<tr><th>{row.pair}</th>{#each row.plays as a}<td class="a{a}">{a === 'P' ? 'Sp' : a}</td>{/each}</tr>{/each}
        </tbody></table></div>
      {:else if show === 'art'}
        <div class="shm big"><small>Casino Trainer</small>{tier} card<b>{gbp(app.WALLET)}</b><small>{title}</small></div>
      {:else if show === 'fm'}
        <div class="shfm{known ? '' : ' shdk'}">
          <Manager {px} who={eq.fm} />
          <div style="height:{Math.round(px * 1.25)}px">
            <div class="fmb">{known ? FMD[eq.fm][15] : "We haven't met yet."}</div>
            {#if known && wide}
              <div class="rw">
                <span><i><Manager mood="wow" px={54} who={eq.fm} /></i>Win</span>
                <span><i><Manager mood="sad" px={54} who={eq.fm} /></i>Loss</span>
                {#if eq.art === 'plain'}<span><i class="shm{['none', 'marquee'].includes(eq.frame) ? ' dk' : ''}"><Manager px={78} who={eq.fm} /></i>Your card</span>{/if}
              </div>
            {/if}
          </div>
        </div>
      {:else}
        <div class="shm"><small>{tier} card</small>{title}<b>{gbp(app.WALLET)}</b></div>
        <div class="shboss{known ? '' : ' shdk'}"><Manager px={Math.round(Math.min(170, h * 0.55))} who={eq.fm} /></div>
      {/if}
    </div>
  </div>
</div>
