<!-- Behind the table: three players, their bets, and what to do with each. Laid out again on every draw, so each new card is dealt in -->
<script lang="ts">
  import { fmFace } from '@casino/state';
  import Cards from './Cards.svelte';
  import { booth, boothNow, clock, timeLeft } from './shift.ts';
  import { pat } from './art.ts';
  import { V } from './venues.ts';
  const v = V[6];
</script>

{#key booth.now}
  {const on = boothNow()}
  {#if on}
    <div class="meta">
      <button class="ico" data-a="leave" aria-label="Leave the shift">‹</button>
      <span>Tips <span style="color:var(--gold)">{on.tips}</span></span>
      <span>{on.name}</span>
      <span role="img" aria-label="Reputation {on.rep} of 5">Rep <span class="st">{'●'.repeat(on.rep)}<i>{'●'.repeat(5 - on.rep)}</i></span></span>
    </div>
    <div class="bar" style="flex:none"><i id="tm" style:width="{(clock.now, timeLeft())}%"></i></div>
    <div class="rail" style="--fa:{v.fa};--fb:{v.fb};--rail:{v.rail}">
      <div class="felt">
        {@html pat(6)}
        <div class="cust">
          {#each on.seats as s, i}
            <button data-a="accuse" data-v={i} class={s.on ? 'on' : ''} aria-label="Accuse {s.name} of a late bet">
              {@html fmFace(s.mood, 44, s.who)}<b>{s.name}</b>
              <Cards cards={s.cards} old={on.fresh ? 0 : 9} />
              <span class="tot">{s.label}</span><span class={['bet', s.late && 'late']}>{s.bet}</span>
            </button>
          {/each}
        </div>
        <div class="arc">{on.note || 'Dealer draws to 16, stands on 17'}</div>
        <div class="zone"><Cards cards={on.me} old={on.old} /><span class="tot">You {on.label}</span></div>
      </div>
    </div>
    <p class="q">{on.ask}</p>
    <div class="ans">{#each on.answers as [k, name]}<button class="btn" data-a="call" data-v={k}>{name}</button>{/each}</div>
  {/if}
{/key}
