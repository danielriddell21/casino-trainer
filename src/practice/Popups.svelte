<!-- Practice's popups: the units, and what comes before and after a run -->
<script module lang="ts">
  import { gbp } from '../shared/core.ts';
  import Popup from '../shared/ui/Popup.svelte';

  export { challenge, lock, placed, setOver, stormOver, sudOver, unit, unitOver, units };
</script>

{#snippet units({ title, list, placement })}
  <Popup {title}>
    <div class="upl">
      {#each list as u, i}
        <button class="up {u.is}" data-k="ustart" data-v={i}><i>{u.is === 'd' ? '✓' : i + 1}</i><span>{u.n}</span>{#if u.is === 'c'}<em>Next</em>{/if}</button>
      {/each}
    </div>
    {#if placement}
      <button class="btn" data-k="plcgo" style="width:100%;margin-top:10px">Placement test: skip what you know (15 hands)</button>
    {/if}
    <button class="btn" data-k="xclose" style="width:100%;margin-top:8px">Close</button>
  </Popup>
{/snippet}

{#snippet unit({ g, i, name, rules, note })}
  <Popup title="Unit {i + 1}: {name}">
    <ul class="gl" style="margin:6px 0 10px">{#each rules as rule}<li>{rule}</li>{/each}</ul>
    <p class="note" style="margin:0 0 12px">{note}</p>
    <div class="row2"><button class="btn" data-k="xclose">Later</button><button class="btn pri" data-k="ubegin" data-v="{g}|{i}">Begin</button></div>
  </Popup>
{/snippet}

{#snippet unitOver({ title, mood, right, text, go, u })}
  <Popup {title} {mood}>
    {#snippet say()}<p><b>{right}/10</b> right. {text}</p>{/snippet}
    {#if go}
      <div class="row2"><button class="btn" data-k="xclose">Done</button><button class="btn pri" data-k="ustart" data-v={u}>{go}</button></div>
    {:else}
      <button class="btn pri" data-k="xclose" style="width:100%">Done</button>
    {/if}
  </Popup>
{/snippet}

{#snippet placed({ u, name })}
  <Popup title="Placement done">
    {#snippet say()}<p>{u ? `Units 1–${u} done. ` : ''}Start at <b>Unit {u + 1}: {name}</b>.</p>{/snippet}
    <div class="row2"><button class="btn" data-k="xclose">Later</button><button class="btn pri" data-k="ustart" data-v={u}>Go</button></div>
  </Popup>
{/snippet}

{#snippet record(best)}
  {#if best.isNew}{' · '}<b style="color:var(--gold)">New best!</b>{:else}{` · Best ${best.was}`}{/if}
{/snippet}

{#snippet stormOver({ g, right, of, coins, best })}
  <Popup title="Storm over">
    {#snippet say()}<p><b>{right}</b> right out of {of}{@render record(best)}</p>{/snippet}
    <p class="note" style="margin:0 0 12px">Coins earned: {gbp(coins)}</p>
    <div class="row2"><button class="btn" data-k="xclose">Done</button><button class="btn pri" data-k="stormgo" data-v={g}>Again</button></div>
  </Popup>
{/snippet}

{#snippet sudOver({ g, title, run, best })}
  <Popup {title} mood="sad">
    {#snippet say()}<p>Run: <b>{run}</b> right{@render record(best)}</p>{/snippet}
    <div class="row2"><button class="btn" data-k="xclose">Done</button><button class="btn pri" data-k="sudgo" data-v={g}>Again</button></div>
  </Popup>
{/snippet}

{#snippet lock()}
  <Popup title="Lock the dealer card">
    {#snippet say()}<p>Every hand will be against this card.</p>{/snippet}
    <div class="kb" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">
      {#each [2, 3, 4, 5, 6, 7, 8, 9, 10, 1] as up}
        <button class="btn" data-k="lockset" data-v={up} style="padding:12px 0;font-weight:800">{up === 1 ? 'A' : up}</button>
      {/each}
    </div>
    <button class="btn" data-k="xclose" style="width:100%;margin-top:10px">Cancel</button>
  </Popup>
{/snippet}

{#snippet setOver({ g, name, right, coins, left })}
  <Popup title="{name} done">
    {#snippet say()}<p><b>{right}/10</b> right · +{gbp(coins)}</p>{/snippet}
    {#if left}<p class="note" style="margin:0 0 8px">{left}{left === 1 ? ' mistake' : ' mistakes'} left to fix.</p>{/if}
    <div class="row2"><button class="btn" data-k="setdone" data-v={g}>Back to Practice</button><button class="btn pri" data-k="setagain" data-v={g}>Go again</button></div>
  </Popup>
{/snippet}

{#snippet challenge({ g, storm, best })}
  <Popup title={storm ? 'Storm' : 'Sudden death'} mood={storm ? 'happy' : 'sad'}>
    {#snippet say()}<p>{storm ? '3 minutes. Answer as many as you can.' : 'No timer. 3 wrong answers and the run ends.'}</p>{/snippet}
    {#if storm}
      <p class="note" style="margin:0 0 12px">Right answers move on instantly. Every 5 in a row adds 5 seconds. A wrong answer costs 10 seconds.{best ? ` Best: ${best}.` : ''}</p>
    {:else if best}
      <p class="note">Best run: {best}</p>
    {/if}
    <div class="row2"><button class="btn" data-k="xclose">Cancel</button><button class="btn pri" data-k={storm ? 'stormgo' : 'sudgo'} data-v={g}>Start</button></div>
  </Popup>
{/snippet}
