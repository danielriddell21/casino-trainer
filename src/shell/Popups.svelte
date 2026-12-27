<!-- Popups about the day (warm-up, streak, daily spin), the bonuses, and what the floor manager says of his own accord -->
<script module lang="ts">
  import { fmFace } from '../shared/floor-managers.ts';
  import Icon from '../shared/ui/Icon.svelte';
  import { chipCol } from './nav.ts';
  import Manager from '../shared/ui/Manager.svelte';
  import Popup from '../shared/ui/Popup.svelte';
  import PrizeWheel from './PrizeWheel.svelte';
  import { bonus } from './bonus.svelte.ts';
  import { dwLbl, slSym } from './events.ts';

  export { coachOff, dailySpin, envelope, goldChip, invitation, notify, prizeWheel, roughRun, scratch, slot, streakLost, tourOver, warmUp, warmedUp };
</script>

{#snippet warmUp({ streak })}
  <Popup title="Daily warm-up">
    {#snippet say()}<p>10 quick hands and 3 roulette payouts. About 2 minutes.</p>{/snippet}
    <p class="note" style="margin:0 0 14px">Finish it to {streak ? `keep your streak going (🔥 ${streak}), ` : ''}earn £10 and get <b>2× coins for 15 minutes</b>.</p>
    <div class="row2"><button class="btn" data-k="xclose">Later</button><button class="btn pri" data-k="warmgo">Start</button></div>
  </Popup>
{/snippet}

{#snippet warmedUp({ streak })}
  <Popup title="Warm-up done">
    {#snippet say()}<p>🔥 {streak}-day streak</p>{/snippet}
    <p class="note" style="margin:0 0 14px">+£10 now, and <b>2× coins</b> on practice for the next 15 minutes.</p>
    <button class="btn pri" data-k="xclose" style="width:100%">Nice</button>
  </Popup>
{/snippet}

{#snippet streakLost({ days, repair })}
  <div class="sadm"><Manager mood="sad" px={76} /></div>
  <div class="xh" style="text-align:center">The floor manager is disappointed</div>
  <div class="crack">🔥<b>{days}</b></div>
  <p style="text-align:center">You threw away a <b>{days}-day streak</b>. I thought we had something going.</p>
  {#if repair}
    <p class="note" style="text-align:center;margin:0 0 12px">You can still repair it today. Tomorrow it's gone for good.</p>
    <div class="row2"><button class="btn" data-k="srgo">Let it go</button><button class="btn pri" data-k="srep">Repair for £{repair}</button></div>
  {:else}
    <button class="btn" data-k="xclose" style="width:100%">Start again</button>
  {/if}
{/snippet}

{#snippet roughRun({ down })}
  <Popup title="Rough run" mood="sad">
    {#snippet say()}<p>You're down £{down.toFixed(0)} this session.</p>{/snippet}
    <p class="note" style="margin:0 0 12px">Win it back: <b>2× practice coins for 10 minutes</b>, starting now.</p>
    <div class="row2"><button class="btn" data-k="xclose">No thanks</button><button class="btn pri" data-k="wbgo">Win it back</button></div>
  </Popup>
{/snippet}

{#snippet coachOff()}
  <Popup title="You know the moves">
    {#snippet say()}<p>Play without the coach and I'll slip you a bonus now and then.</p>{/snippet}
    <div class="row2"><button class="btn" data-k="xclose">Stay in Coach</button><button class="btn pri" data-k="coachoff">Switch to Score</button></div>
  </Popup>
{/snippet}

{#snippet picture(of, pot)}
  {#if of === 'chart'}
    <div class="iwht"><span>{#each 'HHSDHSSDHDSSHHD' as k}<i class="k{k}"></i>{/each}</span></div>
  {:else if of === 'pot'}
    <div class="iblk">{pot}</div>
  {:else}
    <div class="ichip" style:background={chipCol(['bj', 'prac', 'hist'].indexOf(of))}><Icon {of} /></div>
  {/if}
{/snippet}

{#snippet invitation({ isNew, rows, pot })}
  <div class="stage">
    <div class="sign"><small>{isNew ? 'Welcome to' : 'Grand reopening'}</small>Casino Trainer{isNew ? '' : ' v2'}</div>
    <Manager mood="proud" px={128} />
  </div>
  <div class="wab">
    {#each rows as [of, name, text]}
      <div class="wr"><span>{@render picture(of, pot)}</span><div><b>{name}</b><small>{text}</small></div></div>
    {/each}
    <div class="row2"><button class="btn" data-k="welskip">Skip</button><button class="btn pri" data-k="welgo" data-v="0">Show me</button></div>
  </div>
{/snippet}

{#snippet tourOver({ isNew })}
  <Popup title={isNew ? "That's the tour" : "You've got it"}>
    {#snippet say()}<p>{isNew ? 'Now a quick warm-up: 10 hands and 3 payouts.' : 'Your table is ready.'}</p>{/snippet}
    <button class="btn pri" data-k="welend" style="width:100%">{isNew ? 'Start warm-up' : "Let's play"}</button>
  </Popup>
{/snippet}

{#snippet notify({ v })}
  <div class="intro">
    <div class="ib"><Manager px={84} /></div>
    <div class="xh">Stay in the game</div>
    <p>The floor manager will give you a nudge when your streak is on the line.</p>
    <div class="row2"><button class="btn" data-k="introskip" data-v={v}>Skip</button><button class="btn pri" data-k="introon" data-v={v}>Continue</button></div>
  </div>
{/snippet}

<!-- The bonuses. How far each has got is in bonus.svelte.ts -->

{#snippet scratch({ title, mood, amt })}
  {const open = $derived(bonus.step === 'done')}
  <Popup {title} {mood}>
    {#snippet say()}<p>Scratch all three panels.</p>{/snippet}
    <div class="scr" id="scr"><div class="sv">{#each [0, 1, 2] as _}<span>{dwLbl(amt)}</span>{/each}</div><canvas id="scc"></canvas></div>
    <button class={open ? 'btn pri' : 'btn'} id="msok" data-k={open ? 'mscol' : 'scrgo'} data-v={amt} style="width:100%;margin-top:12px">{open ? `Collect ${dwLbl(amt)}` : 'Scratch, or tap to reveal'}</button>
  </Popup>
{/snippet}

{#snippet goldChip({ title, amt })}
  {const up = $derived(bonus.step === 'done')}
  <div class="xh">{title}</div>
  <p>A gold chip from the house.</p>
  <div class="gfelt">
    <button
      class={bonus.step === 'ready' ? 'gchip' : 'gchip gflp'}
      data-k={up ? 'mscol' : 'gflip'}
      data-v={amt}
      aria-label={up ? `Gold chip: ${dwLbl(amt)}, tap to cash in` : 'Gold chip, tap to turn it over'}
    >
      {#if up}<b>{dwLbl(amt)}</b>{:else}<span class="gfm">{@html fmFace('happy', 58)}</span>{/if}
    </button>
  </div>
  <p class="note" id="gnote" style="text-align:center;margin:8px 0 0">{up ? 'Tap again to cash in' : 'Tap the chip to turn it over'}</p>
{/snippet}

{#snippet spinButton(k, style = undefined)}
  {#if bonus.step === 'skip'}
    <button class="btn pri" data-k="fxskip" {style}>Tap to skip</button>
  {:else}
    <button class="btn pri" data-k={k} {style} disabled={bonus.step === 'busy'}>Spin</button>
  {/if}
{/snippet}

{#snippet prizeWheel({ title, mood, prizes })}
  <Popup {title} {mood}>
    {#snippet say()}<p>Spin the bonus wheel. Every slice wins.</p>{/snippet}
    <PrizeWheel {prizes} />
    {#if bonus.step === 'done'}
      <button class="btn pri" data-k="mscol" data-v={bonus.won} style="width:100%;margin-top:12px">Collect {dwLbl(bonus.won)}</button>
    {:else}
      {@render spinButton('mwspin', 'width:100%;margin-top:12px')}
    {/if}
  </Popup>
{/snippet}

{#snippet dailySpin({ prizes, fill })}
  <Popup title="Daily spin" mood="wow">
    {#snippet say()}<p>5 right answers today earns a free spin.</p>{/snippet}
    <PrizeWheel {prizes} {fill} />
    {#if bonus.step === 'done'}
      <div id="dwres">
        <p style="text-align:center;font-size:18px;margin:12px 0 6px"><b>{dwLbl(bonus.won)}</b>{#if bonus.won >= 25}{' 🎉'}{:else if bonus.near}{' '}<small class="note">so close…</small>{/if}</p>
        <div class="row2"><button class="btn" data-k="dwre">Re-spin £5</button><button class="btn pri" data-k="dwcol" data-v={bonus.won}>Collect</button></div>
      </div>
    {:else}
      <div class="row2" style="margin-top:12px"><button class="btn" data-k="dwskip" disabled={bonus.step !== 'ready'}>Skip</button>{@render spinButton('dwspin')}</div>
    {/if}
  </Popup>
{/snippet}

{#snippet envelope({ title, days, amt })}
  <div class="xh">{title}</div>
  <div class={bonus.step === 'ready' ? 'env' : 'env open'} data-k="envopen">
    <div class="eflap"></div>
    <div class="ebody"></div>
    <div class="enote"><small><Manager px={30} /> From the floor manager</small><b>{days} days in a row.</b><span>Here's {dwLbl(amt)} on the house.</span></div>
    <div class="eseal">G</div>
  </div>
  <p class="note" style="text-align:center;margin:10px 0 0" id="envtip" hidden={bonus.step === 'done'}>Tap the envelope</p>
  <button class="btn pri" id="msok" data-k="mscol" data-v={amt} style="width:100%;margin-top:10px" hidden={bonus.step !== 'done'}>Collect {dwLbl(amt)}</button>
{/snippet}

{#snippet slot({ again })}
  <Popup title={bonus.title} mood={bonus.mood} id="slsay">
    {#snippet say()}<p style="margin:0">{bonus.text}</p>{/snippet}
    <div class="slm">
      <div class="slt">★ LUCKY 7s ★</div>
      <div class={bonus.lit.length ? 'slw won' : 'slw'} id="slw">
        {#each bonus.reels as reel, i}
          <div class={bonus.lit[i] ? 'slr wf' : 'slr'}><div class="sls">{#each reel as symbol}<i>{@html slSym(symbol)}</i>{/each}</div></div>
        {/each}
      </div>
      <button class="slv" data-k="slpull" aria-label="Pull the lever"></button>
    </div>
    <div id="slres" style="padding-top:16px">
      {#if bonus.step === 'ready'}
        <button class="btn pri" data-k="slpull" style="width:100%">Pull</button>
      {:else if bonus.step === 'done'}
        <div class={again ? 'row2' : undefined} style={again ? 'margin:0' : undefined}>
          {#if again}<button class="btn" data-k="slre">Pull again £5</button>{/if}
          <button class="btn pri" data-k="mscol" style="width:100%" data-v={bonus.won}>Collect {dwLbl(bonus.won)}</button>
        </div>
      {:else}
        <button class="btn pri" style="width:100%" data-k={bonus.step === 'skip' ? 'fxskip' : undefined} disabled={bonus.step === 'busy'}>{bonus.step === 'skip' ? 'Tap to skip' : 'Good luck…'}</button>
      {/if}
    </div>
  </Popup>
{/snippet}
