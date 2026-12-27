<!-- Career mode's popups. Every button says what it does with data-a -->
<script module lang="ts">
  import Manager from '../shared/ui/Manager.svelte';
  import Loot from './Loot.svelte';
  import Stars from './Stars.svelte';
  import { P, waits } from './progress.ts';
  import { PRIZE, V } from './venues.ts';
  import { SEC } from './progress.ts';
  import { art, kp, seal } from './art.ts';

  export { bossWins, brokePop, finalePop, fussPop, inYourProfile, reportPop, secretPop, startPop, wonPop };
</script>

{#snippet inYourProfile()}
  {@html seal(0, 84, 'sl')}
  <h2>No rush</h2>
  <p>Your invitation is saved in your profile.</p>
  <div class="row"><button class="btn pri" data-a="exit">Show me</button></div>
{/snippet}

{#snippet wonPop({ i, k, boss, title, stars, part, first, more })}
  {#if boss}
    <Manager mood="wince" px={100} who={boss[0]} />
  {:else}
    <div class="stamps">
      {#each [0, 1, 2] as n}
        <div class={['stp', P[i][n] && 'got', n === k && 'new']}>{#if P[i][n]}<div style="--n:{n}">{@html art(i)}</div><b>{#if n === k}<i>{V[i].c}</i>{/if}</b>{:else}<span>{n + 1}</span>{/if}</div>
      {/each}
    </div>
  {/if}
  <h2>{title}</h2>
  <Stars n={stars} />
  <p>{part}% right moves.{stars < 3 ? (stars < 2 ? ' Play 90% right for 2 stars.' : ' Make every move right for 3 stars.') : ''}</p>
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

{#snippet secretPop({ title, list })}
  <h2>{title}</h2>
  <div class="sec">{#each list as b}<div><i>{#if b[0]}{b[0]}{:else}{@html kp(SEC.indexOf(b) + 5, 32)}{/if}</i><span><b>{b[1]}</b><small>{b[2]}</small></span></div>{/each}</div>
  <div class="row"><button class="btn pri" data-a="map">{waits() ? 'A letter for you' : 'Map'}</button></div>
{/snippet}

{#snippet bossWins({ i, boss, him, me })}
  <Manager mood="smug" px={100} who={boss[0]} />
  <h2>{boss[1]} wins</h2>
  <p>{him} against your {me}.</p>
  <div class="row"><button class="btn" data-a="map">Map</button><button class="btn pri" data-a="play" data-v="{i},3">Rematch</button></div>
{/snippet}

{#snippet brokePop({ i, k, city, start })}
  <h2>Out of chips</h2>
  <p>You keep your place on the map. {city} starts you again with {start}.</p>
  <div class="row"><button class="btn" data-a="map">Map</button><button class="btn pri" data-a="play" data-v="{i},{k}">Start again</button></div>
{/snippet}

{#snippet startPop({ k, shift })}
  <Manager px={96} who="l" />
  <h2>Shift {k + 1}: {shift.n}</h2>
  <p>{k ? `${shift.d}. You need ${shift.pass}% right.` : 'Deal by the rules, then settle each bet. Fast and right earns tips.'}</p>
  <p>{k ? 'Watch their chips, not their faces.' : 'If someone adds chips after the deal, tap them.'}</p>
  <div class="row"><button class="btn pri" data-a="clock">Start shift</button></div>
{/snippet}

{#snippet fussPop({ mood, who, title, says, answers })}
  <Manager {mood} px={96} {who} />
  <h2>{title}</h2>
  <p>{says}</p>
  <div style="display:grid;gap:8px;width:100%">{#each answers as text, i}<button class="btn" data-a="calm" data-v={i}>{text}</button>{/each}</div>
{/snippet}

{#snippet reportPop({ ok, k, stars, text, ranks, finish, at })}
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
