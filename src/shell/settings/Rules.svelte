<!-- The blackjack table's rules -->
<script lang="ts">
  import Label from '../../shared/ui/Label.svelte';
  import { setSel } from '../../shared/core.ts';
  import Pills from './Pills.svelte';
  import Toggle from './Toggle.svelte';
  let { v } = $props();
  const DOUBLE = [['any', 'Any 2 cards'], ['911', '9, 10, 11 only'], ['1011', '10, 11 only']];
</script>

{#snippet line(id, name, about, of)}
  <div class={about ? 'srw stk' : 'srw'}><Label {name} {about} /><Pills {id} {of} value={v[id]} /></div>
{/snippet}

{@render line('r_dk', 'Decks', '', [['8', '8'], ['6', '6']])}
{@render line('r_pk', "Dealer's 2nd card", 'No peek: dealer blackjack also takes doubles and splits', [['0', 'After players'], ['1', 'Peeks']])}
{@render line('r_17', 'Soft 17', '', [['0', 'Stands'], ['1', 'Hits']])}
<!-- the phone's own menu opens over the row -->
<div class="srw mnu">
  <Label name="Double on" /><span class="val">{DOUBLE.find(o => o[0] === v.r_db)?.[1]}</span>
  <select aria-label="Double on" value={v.r_db} onchange={e => setSel('r_db', e.currentTarget.value)}>{#each DOUBLE as [k, t]}<option value={k}>{t}</option>{/each}</select>
</div>
<Toggle {v} id="r_das" name="Double after split" about="Not on split aces" />
{@render line('r_cs', 'Shuffling', '', [['1', 'Continuous'], ['0', 'Shoe']])}
<small class="setn">Split aces get one card each. Not for Free Bet Blackjack.</small>
