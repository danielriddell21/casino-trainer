<!-- Your table with friends: its code, who is here and which colour is theirs, and for the host the bots in the empty seats -->
<script module lang="ts">
  import { c2Look } from '@casino/state';
  import { Buttons, Label } from '@casino/ui';

  /* somebody who is here. is: what they are. tag: what they are doing. k, v: what a tap on them does */
  interface Person {
    name: string;
    colour: string;
    is: string;
    tag: string;
    k?: string;
    v?: string | number;
  }
  /* a bot to add or take away. v: which, for the tap */
  interface Bot {
    v: string;
    name: string;
    about: string;
  }
  interface Table {
    code: string;
    leave: string;
    people: Person[] | null;
    empty?: number;
    bots: Bot[] | null;
    bot: Bot | null;
  }

  export { table };
</script>

{#snippet person(p: Person)}
  <span class="frwho"><i class="rbd" style={c2Look(p.colour)}></i><Label name={p.name} about={p.is} /></span><span class="val">{p.tag}</span>
{/snippet}

{#snippet row(k: string, v: string | number, name: string, about: string, val: string)}
  <button class="srw" data-k={k} data-v={v}><Label {name} {about} /><span class="val">{val}</span></button>
{/snippet}

{#snippet table({ code, leave, people, empty, bots, bot }: Table)}
  <div class="hd">Your table</div>
  <div class="note" style="margin:0">At blackjack, friends tap a + seat, then Join with a code</div>
  <div class="frcode">{code}</div>
  <Buttons of={[{ t: leave, k: 'frleave' }, { t: 'Share code', k: 'frshare', pri: true }]} />
  {#if people}
    <!-- roulette has no seats to look at, so the sheet says who is here -->
    <div class="grp seatwho" style="margin-top:14px">
      {#each people as p}
        {#if p.k}<button class="srw" data-k={p.k} data-v={p.v}>{@render person(p)}</button>{:else}<div class="srw">{@render person(p)}</div>{/if}
      {/each}
      {#if empty !== undefined}{@render row('seatadd', empty, 'Add a bot', '', '+')}{/if}
    </div>
  {/if}
  {#if bots}
    <div class="hd" style="margin-top:14px">Or add a bot</div>
    <div class="grp seatwho">{#each bots as b}{@render row('frbot', b.v, b.name, b.about, '+')}{/each}</div>
  {/if}
  {#if bot}
    <div class="grp seatwho" style="margin-top:14px">{@render row('frbot', bot.v, bot.name, bot.about, 'Remove')}</div>
  {/if}
  <Buttons of={[{ t: 'Close', k: 'spclose' }]} top={10} />
{/snippet}
