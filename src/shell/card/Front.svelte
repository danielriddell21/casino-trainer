<!-- The card itself: who you are and what is in your pot, then the streak and the badges -->
<script lang="ts">
  import Manager from '../../shared/ui/Manager.svelte';
  import Head from './Head.svelte';
  import Progress from './Progress.svelte';
  import Stamp from './Stamp.svelte';
  let { on } = $props();
</script>

<Head small="Casino Trainer" big={on.frame} sale={on.sale} />
<div class="pa">
  <div class="pcf">
    <Manager px={210} />
    {#if on.pins.length}
      <div class="pnr">{#each on.pins as p}<button class="pin got{p.trophy ? ' tr' : ''}" data-k="pinsee" data-v={p.id} aria-label="{p.name}, pinned">{@html p.picture}</button>{/each}</div>
    {/if}
    <b class={on.pot.length > 8 ? 'l' : undefined}>{on.pot}</b>
    <span>{on.title}</span>
  </div>
  {#if on.career}{@render on.career.what(on.career.props)}{/if}
</div>
<div class="pb">
  <button class="pbx" data-k="pcs" data-v="s">
    <div>{on.streak}<span>gift in {on.gift}</span></div>
    <div class="stp">{#each on.days as day}<Stamp {day} />{/each}</div>
  </button>
  <button class="pbx" data-k="pcs" data-v="p">
    <div>Badges<span>{on.count}</span></div>
    <div class="row">{#each on.badges as b}<div class={b.got ? 'pin got' : 'pin'}><span>{b.icon}</span></div>{/each}</div>
    {#if on.next}
      <div class="nx"><span>Next: {on.next.name}</span><span>{on.next.text}</span></div>
      <Progress part={on.next.part} />
    {/if}
  </button>
</div>
