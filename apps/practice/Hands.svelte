<!-- Blackjack practice: one hand at a time against one dealer card -->
<script lang="ts">
  import { NAME } from '@casino/state';
  import { Buttons, Cards } from '@casino/ui';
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
        <Cards of={cards?.dealer} id="dr_d" />
        <div class="lab" style="margin-top:14px">You</div>
        <Cards of={cards?.mine} id="dr_p" />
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
        <Buttons of={[{ t: said.next || 'Next hand', id: 'drnx', k: 'drnx', pri: true }]} top={8} hidden={!said.next} />
      </div>
    </div>
  </div>
</section>
