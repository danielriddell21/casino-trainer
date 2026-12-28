<!-- Career mode's popups. Every button says what it does with data-a -->
<script module lang="ts">
  import { Manager } from '@casino/ui';
  import Loot from './Loot.svelte';
  import MiniCard from './MiniCard.svelte';
  import Stars from './Stars.svelte';
  import { P, SEC, waits } from './progress.ts';
  import { PRIZE, V } from './venues.ts';
  import { art, kp, seal } from './art.ts';

  /* a table won. part: how many moves in a hundred were right. card: with the strategy card. more: a secret reward follows */
  interface Won {
    i: number;
    k: number;
    boss: string[] | null;
    title: string;
    stars: number;
    part: number;
    first: boolean;
    card: boolean;
    more: boolean;
  }
  /* somebody making trouble during a shift */
  interface Fuss {
    mood: string;
    who: string;
    title: string;
    says: string;
    answers: string[];
  }
  /* how a shift went. at: the next one to pass. finish: that was the last */
  interface Report {
    ok: boolean;
    k: number;
    stars: number;
    text: string;
    ranks: { me: boolean; name: string; text: string }[];
    finish: boolean;
    at: number;
  }

  function advice(stars: number) {
    if (stars > 2) return '';
    return stars < 2 ? ' Play 90% right for 2 stars.' : ' Make every move right for 3 stars.';
  }

  export { bossWins, brokePop, downPop, finalePop, fussPop, inYourProfile, reportPop, secretPop, startPop, wonPop };
</script>

{#snippet inYourProfile()}
  {@html seal(0, 84, 'sl')}
  <h2>No rush</h2>
  <p>Your invitation is saved in your profile.</p>
  <div class="row"><button class="btn pri" data-a="exit">Show me</button></div>
{/snippet}

{#snippet wonPop({ i, k, boss, title, stars, part, first, card, more }: Won)}
  {#if boss}
    <Manager mood="wince" px={100} who={boss[0]} />
  {:else}
    <div class="stamps">
      {#each [0, 1, 2] as n}
        <div class={['stp', P[i][n] && 'got', n === k && 'new']}>
          {#if P[i][n]}<div style="--n:{n}">{@html art(i)}</div><b>{#if n === k}<i>{V[i].c}</i>{/if}</b>{:else}<span>{n + 1}</span>{/if}
        </div>
      {/each}
    </div>
  {/if}
  <h2>{title}</h2>
  <Stars n={stars} />
  {#if card}
    <p>{part}% right moves, with the strategy card.</p>
    <p class="sm mut">Replay without the card for up to 3 stars.</p>
  {:else}
    <p>{part}% right moves.{advice(stars)}</p>
  {/if}
  {#if boss}
    {#if first}<Loot {i} n={PRIZE[i]} />{:else}<p class="sm mut">Prize already paid. Replays earn stars.</p>{/if}
  {/if}
  <div class="row">
    {#if more}
      <button class="btn pri" data-a="map">And one more thing</button>
    {:else if boss && first}
      <button class="btn pri" data-a="map">{i === 6 ? 'Cash out' : 'A letter for you'}</button>
    {:else}
      <button class="btn" data-a="play" data-v="{i},{k}">Replay</button><button class="btn pri" data-a="map">Map</button>
    {/if}
  </div>
{/snippet}

{#snippet secretPop({ title, list }: { title: string; list: typeof SEC })}
  <h2>{title}</h2>
  <div class="sec">
    {#each list as b}
      <div><i>{#if b[0]}{b[0]}{:else}{@html kp(SEC.indexOf(b) + 5, 32)}{/if}</i><span><b>{b[1]}</b><small>{b[2]}</small></span></div>
    {/each}
  </div>
  <div class="row"><button class="btn pri" data-a="map">{waits() ? 'A letter for you' : 'Map'}</button></div>
{/snippet}

{#snippet cost(run: boolean)}
  <p class="cost">A win with it earns 1 star at most.</p>
  <p class="sm mut">It won’t count for No earpiece{run ? ', and it ends a Gambler Mastermind run' : ''}. Replay without it for up to 3 stars.</p>
{/snippet}

{#snippet choices(i: number, k: number, again: string, offer: boolean)}
  {#if offer}<div class="row"><button class="btn pri" data-a="take" data-v="{i},{k}">Take the card</button></div>{/if}
  <div class="row"><button class="btn" data-a="map">Map</button><button class={['btn', !offer && 'pri']} data-a="play" data-v="{i},{k}">{again}</button></div>
{/snippet}

{#snippet bossWins({ i, boss, him, me, offer }: { i: number; boss: string[]; him: string; me: string; offer: boolean })}
  {#if offer}<MiniCard />{:else}<Manager mood="smug" px={100} who={boss[0]} />{/if}
  <h2>{boss[1]} wins</h2>
  <p>{him} against your {me}.{offer ? ' Want a strategy card for the rematch? It shows the right move for every hand.' : ''}</p>
  {#if offer}{@render cost(true)}{/if}
  {@render choices(i, 3, 'Rematch', offer)}
{/snippet}

{#snippet brokePop({ i, k, city, start, offer }: { i: number; k: number; city: string; start: string; offer: boolean })}
  {#if offer}
    <MiniCard />
    <h2>Out of chips again</h2>
    <p>Want a strategy card for this table? It shows the right move for every hand.</p>
    {@render cost(false)}
  {:else}
    <h2>Out of chips</h2>
    <p>You keep your place on the map. {city} starts you again with {start}.</p>
  {/if}
  {@render choices(i, k, 'Start again', offer)}
{/snippet}

{#snippet downPop({ i, k }: { i: number; k: number })}
  <MiniCard />
  <h2>Tough table?</h2>
  <p>Want a strategy card for {k < 3 ? `mission ${k + 1}` : 'the boss'} in {V[i].c}? It shows the right move for every hand.</p>
  {@render cost(true)}
  <div class="row"><button class="btn" data-a="closepop">No thanks</button><button class="btn pri" data-a="take" data-v="{i},{k}">Take the card</button></div>
{/snippet}

{#snippet startPop({ k, shift }: { k: number; shift: { n: string; d: string; pass: number } })}
  <Manager px={96} who="l" />
  <h2>Shift {k + 1}: {shift.n}</h2>
  <p>{k ? `${shift.d}. You need ${shift.pass}% right.` : 'Deal by the rules, then settle each bet. Fast and right earns tips.'}</p>
  <p>{k ? 'Watch their chips, not their faces.' : 'If someone adds chips after the deal, tap them.'}</p>
  <div class="row"><button class="btn pri" data-a="clock">Start shift</button></div>
{/snippet}

{#snippet fussPop({ mood, who, title, says, answers }: Fuss)}
  <Manager {mood} px={96} {who} />
  <h2>{title}</h2>
  <p>{says}</p>
  <div style="display:grid;gap:8px;width:100%">
    {#each answers as text, i}<button class="btn" data-a="calm" data-v={i}>{text}</button>{/each}
  </div>
{/snippet}

{#snippet reportPop({ ok, k, stars, text, ranks, finish, at }: Report)}
  <Manager mood={ok ? 'proud' : 'sad'} px={84} who="l" />
  <h2>{ok ? 'Shift done' : 'Sent home early'}</h2>
  <Stars n={stars} />
  <p>{text}</p>
  <div class="rank">{#each ranks as r}<div class={r.me ? 'me' : ''}><span>{r.name}</span><span>{r.text}</span></div>{/each}</div>
  <div class="row">
    <button class="btn" data-a="shift" data-v={k}>Replay</button>
    {#if finish}<button class="btn pri" data-a="finale">Finish</button>
    {:else if ok && at >= 0}<button class="btn pri" data-a="shift" data-v={at}>Next shift</button>
    {:else}<button class="btn pri" data-a="map">Map</button>
    {/if}
  </div>
{/snippet}

{#snippet finalePop()}
  <Manager mood="proud" px={120} who="l" />
  <h2>You run the floor now</h2>
  <p>Four shifts passed. The Legend hands you the keys.</p>
  <Loot i={7} n={1000} />
  <div class="row"><button class="btn" data-a="closepop">Map</button><button class="btn pri" data-a="exit">See your profile</button></div>
{/snippet}
