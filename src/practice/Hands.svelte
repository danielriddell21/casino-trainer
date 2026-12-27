<!-- Blackjack practice: one hand at a time against one dealer card -->
<script lang="ts">
  import Card from '../shared/ui/Card.svelte';
  import { NAME } from '../shared/core.ts';
  import TableExtras from './TableExtras.svelte';
  import Top from './Top.svelte';
  import { drill, drillNow, hand, handNow } from './practice.ts';
  const cards = $derived((hand.now, handNow())), said = $derived((drill.now, drillNow()));
</script>

<section id="s_bd" class="panel" hidden>
  <Top g="bj" />
  <div class="two">
    <div>
      <div class="tbl dtbl">
        <div class="lab">Dealer</div>
        <div class="cards" id="dr_d">{#each cards?.dealer as face (face.card)}<Card {face} />{/each}</div>
        <div class="lab" style="margin-top:14px">You</div>
        <div class="cards" id="dr_p">{#each cards?.mine as face (face.card)}<Card {face} />{/each}</div>
        <div style="text-align:center"><span class="tot" id="dr_t">{cards?.total}</span></div>
        <TableExtras />
      </div>
    </div>
    <div>
      <div class="acts" style="margin-top:10px">
        {#each ['H', 'S', 'D', 'P'] as a}<button class="btn" data-k="dr" data-v={a} disabled={!said.can(a)}>{NAME[a]}</button>{/each}
      </div>
      <div class="fbw" id="fbw">
        <!-- the coach's own sentences, with their bold words -->
        <div class={said.look} id="fb">{@html said.html}</div>
        <button class="btn pri" id="drnx" data-k="drnx" style="width:100%;margin-top:8px" hidden={!said.next}>{said.next || 'Next hand'}</button>
      </div>
    </div>
  </div>
</section>
