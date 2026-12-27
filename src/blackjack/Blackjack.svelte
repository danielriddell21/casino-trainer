<!-- The blackjack table: the numbers for this visit, the felt with everyone's cards and chips, and the buttons under it -->
<script lang="ts">
  import Cards from '../shared/ui/Cards.svelte';
  import Controls from './Controls.svelte';
  import Mine from './Mine.svelte';
  import Seat from './Seat.svelte';
  import SideBoxes from './SideBoxes.svelte';
  import { controls, controlsNow, play, playNow } from './blackjack.ts';
  const on = $derived((play.now, playNow())), bar = $derived((controls.now, controlsNow()));
</script>

<section id="s_bp" class="panel">
  <div class="sbar" id="gst">
    {#each bar.stats as s}<div><b class={s.look}>{s.v}</b>{s.t}</div>{/each}
  </div>
  <div class="two">
    <div>
      <div class="tbl" id="tbl">
        <div class="tnote" id="tnote" hidden></div>
        <div class="zone">
          <Cards of={on.dealer} id="dcards" />
          <span class="tot" id="dtot" style:visibility={on.total ? 'visible' : 'hidden'}>{on.total || '-'}</span>
          {#if on.reveal}<button class="revb" data-k="reveal"><span>Tap for the dealer's last card</span></button>{/if}
        </div>
        <div class="arc" id="arc">{on.rule}</div>
        <div class="seats" id="seats">
          {#each on.seats as seat (seat.at)}<Seat {seat} />{/each}
        </div>
        <Mine you={on.you} />
        <div class="skiph" id="skiph" hidden>tap to speed up</div>
        <SideBoxes />
        <div class="rtoast coach" id="rtoast" hidden></div>
        <div id="coach"></div>
      </div>
    </div>
    <div><Controls {bar} /></div>
  </div>
</section>
