<!-- Practice's popups: the units, and what comes before and after a run -->
<script module lang="ts">
  import { UPS } from '@casino/rules';
  import { gbp } from '@casino/state';
  import { Buttons, Popup } from '@casino/ui';

  interface Units { title: string; list: { n: string; is: string }[]; placement: boolean }
  interface Unit { g: string; i: number; name: string; rules: string[]; note: string }
  interface UnitOver { title: string; mood: string; right: number; text: string; go?: string; u?: number }
  interface Best { isNew: boolean; was: number }
  interface StormOver { g: string; right: number; of: number; coins: number; best: Best }
  interface SudOver { g: string; title: string; run: number; best: Best }
  interface SetOver { g: string; name: string; right: number; coins: number; left: number }

  export { challenge, lock, machineOpen, placed, setOver, stormOver, sudOver, unit, unitOver, units };
</script>

{#snippet units({ title, list, placement }: Units)}
  <Popup {title}>
    <div class="upl">
      {#each list as u, i}
        <button class="up {u.is}" data-k="ustart" data-v={i}>
          <i>{u.is === 'd' ? '✓' : i + 1}</i><span>{u.n}</span>{#if u.is === 'c'}<em>Next</em>{/if}
        </button>
      {/each}
    </div>
    {#if placement}
      <Buttons of={[{ t: 'Placement test: skip what you know (15 hands)', k: 'plcgo' }]} top={10} />
    {/if}
    <Buttons of={[{ t: 'Close', k: 'xclose' }]} top={8} />
  </Popup>
{/snippet}

{#snippet unit({ g, i, name, rules, note }: Unit)}
  <Popup title="Unit {i + 1}: {name}">
    <ul class="gl" style="margin:6px 0 10px">{#each rules as rule}<li>{rule}</li>{/each}</ul>
    <p class="note" style="margin:0 0 12px">{note}</p>
    <Buttons of={[{ t: 'Later', k: 'xclose' }, { t: 'Begin', k: 'ubegin', v: `${g}|${i}`, pri: true }]} />
  </Popup>
{/snippet}

{#snippet unitOver({ title, mood, right, text, go, u }: UnitOver)}
  <Popup {title} {mood}>
    {#snippet say()}<p><b>{right}/10</b> right. {text}</p>{/snippet}
    {#if go}
      <Buttons of={[{ t: 'Done', k: 'xclose' }, { t: go, k: 'ustart', v: u, pri: true }]} />
    {:else}
      <Buttons of={[{ t: 'Done', k: 'xclose', pri: true }]} />
    {/if}
  </Popup>
{/snippet}

{#snippet placed({ u, name }: { u: number; name: string })}
  <Popup title="Placement done">
    {#snippet say()}<p>{u ? `Units 1–${u} done. ` : ''}Start at <b>Unit {u + 1}: {name}</b>.</p>{/snippet}
    <Buttons of={[{ t: 'Later', k: 'xclose' }, { t: 'Go', k: 'ustart', v: u, pri: true }]} />
  </Popup>
{/snippet}

{#snippet record(best: Best)}
  {#if best.isNew}{' · '}<b style="color:var(--gold)">New best!</b>{:else}{` · Best ${best.was}`}{/if}
{/snippet}

{#snippet stormOver({ g, right, of, coins, best }: StormOver)}
  <Popup title="Storm over">
    {#snippet say()}<p><b>{right}</b> right out of {of}{@render record(best)}</p>{/snippet}
    <p class="note" style="margin:0 0 12px">Coins earned: {gbp(coins)}</p>
    <Buttons of={[{ t: 'Done', k: 'xclose' }, { t: 'Again', k: 'stormgo', v: g, pri: true }]} />
  </Popup>
{/snippet}

{#snippet sudOver({ g, title, run, best }: SudOver)}
  <Popup {title} mood="sad">
    {#snippet say()}<p>Run: <b>{run}</b> right{@render record(best)}</p>{/snippet}
    <Buttons of={[{ t: 'Done', k: 'xclose' }, { t: 'Again', k: 'sudgo', v: g, pri: true }]} />
  </Popup>
{/snippet}

{#snippet lock()}
  <Popup title="Lock the dealer card">
    {#snippet say()}<p>Every hand will be against this card.</p>{/snippet}
    <div class="kb" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">
      {#each UPS as up}
        <button class="btn" data-k="lockset" data-v={up} style="padding:12px 0;font-weight:800">{up === 1 ? 'A' : up}</button>
      {/each}
    </div>
    <Buttons of={[{ t: 'Cancel', k: 'xclose' }]} top={10} />
  </Popup>
{/snippet}

{#snippet setOver({ g, name, right, coins, left }: SetOver)}
  <Popup title="{name} done">
    {#snippet say()}<p><b>{right}/10</b> right · +{gbp(coins)}</p>{/snippet}
    {#if left}<p class="note" style="margin:0 0 8px">{left}{left === 1 ? ' mistake' : ' mistakes'} left to fix.</p>{/if}
    <Buttons of={[{ t: 'Back to Practice', k: 'setdone', v: g }, { t: 'Go again', k: 'setagain', v: g, pri: true }]} />
  </Popup>
{/snippet}

{#snippet challenge({ g, storm, best }: { g: string; storm: boolean; best?: number })}
  <Popup title={storm ? 'Storm' : 'Sudden death'} mood={storm ? 'happy' : 'sad'}>
    {#snippet say()}<p>{storm ? '3 minutes. Answer as many as you can.' : 'No timer. 3 wrong answers and the run ends.'}</p>{/snippet}
    {#if storm}
      <p class="note" style="margin:0 0 12px">
        Right answers move on instantly. Every 5 in a row adds 5 seconds. A wrong answer costs 10 seconds.{best ? ` Best: ${best}.` : ''}
      </p>
    {:else if best}
      <p class="note">Best run: {best}</p>
    {/if}
    <Buttons of={[{ t: 'Cancel', k: 'xclose' }, { t: 'Start', k: storm ? 'stormgo' : 'sudgo', v: g, pri: true }]} />
  </Popup>
{/snippet}

{#snippet machineOpen({ names, id }: { names: string[]; id: string })}
  <Popup title={names.length > 1 ? `${names.length} machines are on` : `${names[0]} is on`} mood="wink">
    {#snippet say()}<p>The tables are shut, but I left the arcade open for you. Don't tell the boss.</p>{/snippet}
    {#if names.length > 1}<p class="note" style="margin:0 0 12px">{names.join(', ')}</p>{/if}
    <Buttons of={[{ t: 'Later', k: 'xclose' }, { t: 'Take me there', k: 'after', v: id, pri: true }]} />
  </Popup>
{/snippet}
