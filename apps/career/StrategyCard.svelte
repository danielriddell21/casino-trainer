<!-- The strategy card hanging over a career table, with the hand it is wanted for in words -->
<script lang="ts">
  import { UPS } from '@casino/rules';
  import { strategy, strategyNow, TABS } from './strategy.ts';
  const on = $derived((strategy.now, strategyNow()));
  const KEY = [['H', 'Hit'], ['S', 'Stand'], ['Sp', 'Split'], ['D', 'Double'], ['Ds', 'Double or stand']];
</script>

{#if on}
  <div id="strategy" role="dialog" aria-label="Strategy card">
    <h2>{#if on.hand}You have {on.hand.you}, the dealer shows {on.hand.dealer}{:else}Strategy card{/if}</h2>
    <div class="sides">
      {#each TABS as [v, name]}<button data-a="side" data-v={v} aria-pressed={v === on.tab}>{name}</button>{/each}
    </div>
    <table>
      <tbody>
        <tr><th></th>{#each UPS as u}<th>{u === 1 ? 'A' : u}</th>{/each}</tr>
        {#each on.rows as r}<tr><th>{r.name}</th>{#each r.cells as t}<td class="p{t}">{t}</td>{/each}</tr>{/each}
      </tbody>
    </table>
    <div class="key">{#each KEY as [t, name]}<span><i class="p{t}">{t}</i>{name}</span>{/each}</div>
    <button class="away" data-a="strategy" aria-label="Put the card away"></button>
  </div>
{/if}
