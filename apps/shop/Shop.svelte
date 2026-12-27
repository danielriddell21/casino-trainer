<!-- The shop: a window showing what is picked, its name and one button, then the shelves. shop.ts says what is on them -->
<script lang="ts">
  import { app } from '@casino/state';
  import ItemPicture from './ItemPicture.svelte';
  import ShopWindow from './ShopWindow.svelte';
  import { inWindow, picked, shelves, stock, tabs } from './shop.ts';
  const shown = $derived((stock.now, shelves())), win = $derived((picked.now, inWindow()));
</script>

<div id="shop" role="dialog" aria-modal="true" aria-label="Shop" hidden>
  <div id="shhd"><b>Shop</b><span id="shpot">{win?.pot}</span><button id="shx" data-k="shopx" aria-label="Close shop">✕</button></div>
  <div id="shwin"><div id="shstg">{#if win}<ShopWindow of={win} />{/if}</div><span id="shsale" hidden={!win?.off}>{win?.off}</span></div>
  <div id="shinf">
    {#if win}
      <div aria-live="polite"><b>{win.name}</b><small>{win.about}</small></div>
      <button
        class={['btn', { pri: win.button.go, lk: win.button.locked }]}
        data-k={win.button.k}
        data-v={win.button.v}
        disabled={!win.button.k}
      >{win.button.t}</button>
    {/if}
  </div>
  <div id="shtab">
    {#if shown}
      {#each tabs as [id, name]}
        {const on = $derived((stock.now, id === app.SHF))}
        <button data-k="shtab" data-v={id} aria-pressed={on} class={on ? 'on' : undefined}>{name}</button>
      {/each}
    {/if}
  </div>
  <div id="shbody">
    {#each shown || [] as shelf (app.SHF + shelf.name)}
      <h3>{shelf.name}</h3>
      <div class="shf">
        <div class="shst" data-n={shelf.name}>
          {#each shelf.items as t (t.k)}
            <button class="shi{win?.k === t.k ? ' on' : ''}{t.locked ? ' lk' : ''}" data-k="shpick" data-v={t.k}>
              <span><ItemPicture c={t.c} id={t.id} />{#if t.mark}<u class={t.mark.look}>{t.mark.t}</u>{/if}</span>
              <b>{t.name}</b>
              <small>{#if t.was}<s>{t.was}</s>{/if}{t.t}</small>
              {#if t.near}<i><i style="width:{t.near}%"></i></i>{/if}
            </button>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</div>
