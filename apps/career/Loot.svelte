<!-- What a beaten boss hands over: a trophy, themselves as a floor manager, and pieces for the shop -->
<script lang="ts">
  import { gbp, parts } from '@casino/state';
  import { Manager } from '@casino/ui';
  import { CB, CHP, FDB, KEEP, kp, spk } from './art.ts';
  import { BADGE, type Gift, GIVE, mgr, mgrN, TYP } from './progress.ts';
  let { i, n }: { i: number; n: number } = $props();
  /* the shop's own picture of a set of card faces: its colour, and what is on it */
  const face = (id: string) => parts.shop.SHOPI.cf.it.find(x => x[0] === id)?.slice(3) ?? [];
</script>

{#snippet picture([kind, id, , extra]: Gift)}
  {#if extra}
    {#if id === 'pastel'}<span class="tch" style="background:#f3a6b8;border-color:#fff;color:#26203a">£5</span>
    {:else if id === 'sparks'}{@html spk(1)}
    {:else if id === 'fireworks'}{@html spk(0)}
    {:else if id === 'goldrain'}{@html spk(2)}
    {:else if id === 'diamond'}<span class="tcb" style="background:linear-gradient(135deg,#bfe8ff,#5fb3e8 40%,#e9f7ff 60%,#7cc4f0)"></span>
    {:else if id === 'gold'}<span class="tsw" style="background:#7a6020"></span>
    {:else}<span class="tcf" style="background:{face(id)[0]}">{@html face(id)[1]}</span>
    {/if}
  {:else if kind === 'frame'}<span class="tfr"></span>
  {:else if kind === 'title'}<span class="tl">The House</span>
  {:else if kind === 'fd'}<span class="tsw" style="background:#1e6d48">
      <s style="position:absolute;left:0;top:0;width:300%;height:300%;transform:scale(.3334);transform-origin:0 0;background:{FDB[i]}"></s>
    </span>
  {:else if kind === 'cb'}<span class="tcb" style={CB[i]}></span>
  {:else}<span class="tch" style={CHP(i)}>£10</span>
  {/if}
{/snippet}

<div class="loot">
  <div>{@html kp(i, 46)}<b>{KEEP[i][0]}</b><small>Trophy</small></div>
  {#if i < 7}<div><Manager px={54} who={mgr(i)} /><b>{mgrN(i)}</b><small>Floor manager</small></div>{/if}
  {#each GIVE[i] as g}<div>{@render picture(g)}{#if g[0] !== 'title'}<b>{g[2]}</b>{/if}<small>{TYP[g[0]]}</small></div>{/each}
</div>
<p><b style="color:var(--gold)">+{gbp(n)} to your pot</b><br />{BADGE[i][0]} {BADGE[i][1]} badge</p>
