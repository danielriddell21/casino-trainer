<!-- A tile's picture: the real thing, not a swatch. Also on the popups that say something is unlocked -->
<script lang="ts">
  import { fmOpen } from '../shared/floor-managers.ts';
  import Card from '../shared/ui/Card.svelte';
  import Manager from '../shared/ui/Manager.svelte';
  import PracticeCoin from '../shared/ui/PracticeCoin.svelte';
  import ShopWheel from './ShopWheel.svelte';
  import { SHC, SHOP, blCss, dressed, shIt, showCard } from './shop.ts';
  let { c, id }: { c: string; id: string } = $props();
  const item = $derived(shIt(c, id)), printed = $derived(id === 'logo' || id === 'goldleaf');
  const back = $derived(c === 'fm' ? 'radial-gradient(circle at 50% 40%,#2a7a52,#123d27)' : c === 'title' || c === 'cel' ? '#0f2f20' : '#17573a');
</script>

{#if c === 'felt'}
  <span class="shp pv" data-sfelt={id}><span class="tbl"></span></span>
{:else if c === 'fd'}
  <span class="shp pv" data-sfd={printed ? 'plain' : id}><span class="tbl">{#if printed}{@html item[4]}{/if}</span></span>
{:else}
  <span class="shp pv{c === 'fm' && !fmOpen(id) ? ' shdk' : ''}" {...dressed(c === 'art' ? { art: id, frame: SHOP.eq.frame } : { [c]: id })} style="background:{back}">
    {#if c === 'cb'}
      <span class="card back"></span>
    {:else if c === 'cf'}
      <span class="two">
        <Card face={showCard('A', '♠')} /><Card face={showCard('K', '♥')} />
        {#if id === 'four'}<Card face={showCard('Q', '♦')} /><Card face={showCard('J', '♣')} />{/if}
      </span>
    {:else if c === 'chips'}
      <span class="two"><span class="chip c2">£2</span><span class="chip c5">£5</span></span>
    {:else if c === 'ce'}
      <span class="two"><span class="chip c2">£2</span><span class="chip c10">£10</span></span>
    {:else if c === 'coin'}
      <span class="two" style="align-items:center"><PracticeCoin amount={0.5} /><PracticeCoin amount={2} /></span>
    {:else if c === 'wheel'}
      <span style="position:absolute;width:150%;left:-25%;top:6px"><ShopWheel wheel={id} ball="ivory" /></span>
    {:else if c === 'ball'}
      <span class="shb" style={blCss(id)}></span>
    {:else if c === 'look'}
      <span class="lkc">{#each ['H', 'S', 'D', 'P'] as a}<i class="a{a}">{a === 'P' ? 'Sp' : a}</i>{/each}</span>
    {:else if c === 'frame' || c === 'art'}
      <span class="shm"></span>
    {:else if c === 'fm'}
      <Manager px={62} who={id} />
    {:else if c === 'title'}
      <span class="ttl">{item[1]}</span>
    {:else}
      <svg viewBox="0 0 56 50" width="56" height="50" aria-hidden="true">{@html SHC[id]}</svg>
    {/if}
  </span>
{/if}
