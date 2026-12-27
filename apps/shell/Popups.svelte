<!-- Popups about the day (warm-up, streak, daily spin), the bonuses, and what the floor manager says of his own accord -->
<script module lang="ts">
  import { fmFace, pTxt } from '@casino/state';
  import { Buttons, Icon, Manager, Popup } from '@casino/ui';
  import { chipCol } from './nav.ts';
  import HomeScreen from './HomeScreen.svelte';
  import PrizeWheel from './PrizeWheel.svelte';
  import { bonus } from './bonus.svelte.ts';
  import { slSym } from './events.ts';

  /* the button that starts the wheel, and skips it once it turns */
  function spin(k: string) {
    return bonus.step === 'skip' ? { t: 'Tap to skip', k: 'fxskip', pri: true } : { t: 'Spin', k, pri: true, off: bonus.step === 'busy' };
  }

  export { coachOff, dailySpin, envelope, goldChip, homeScreen, invitation, notify, prizeWheel, roughRun, scratch, slot, streakLost, tourOver, unsaved, warmUp, warmedUp };
</script>

{#snippet warmUp({ streak }: { streak: number })}
  <Popup title="Daily warm-up">
    {#snippet say()}<p>10 quick hands and 3 roulette payouts. About 2 minutes.</p>{/snippet}
    <p class="note" style="margin:0 0 14px">Finish it to {streak ? `keep your streak going (🔥 ${streak}), ` : ''}earn £10 and get <b>2× coins for 15 minutes</b>.</p>
    <Buttons of={[{ t: 'Later', k: 'xclose' }, { t: 'Start', k: 'warmgo', pri: true }]} />
  </Popup>
{/snippet}

{#snippet warmedUp({ streak }: { streak: number })}
  <Popup title="Warm-up done">
    {#snippet say()}<p>🔥 {streak}-day streak</p>{/snippet}
    <p class="note" style="margin:0 0 14px">+£10 now, and <b>2× coins</b> on practice for the next 15 minutes.</p>
    <Buttons of={[{ t: 'Nice', k: 'xclose', pri: true }]} />
  </Popup>
{/snippet}

{#snippet streakLost({ days, repair }: { days: number; repair: number })}
  <div class="sadm"><Manager mood="sad" px={76} /></div>
  <div class="xh" style="text-align:center">The floor manager is disappointed</div>
  <div class="crack">🔥<b>{days}</b></div>
  <p style="text-align:center">You threw away a <b>{days}-day streak</b>. I thought we had something going.</p>
  {#if repair}
    <p class="note" style="text-align:center;margin:0 0 12px">You can still repair it today. Tomorrow it's gone for good.</p>
    <Buttons of={[{ t: 'Let it go', k: 'srgo' }, { t: `Repair for £${repair}`, k: 'srep', pri: true }]} />
  {:else}
    <Buttons of={[{ t: 'Start again', k: 'xclose' }]} />
  {/if}
{/snippet}

{#snippet roughRun({ down }: { down: number })}
  <Popup title="Rough run" mood="sad">
    {#snippet say()}<p>You're down £{down.toFixed(0)} this session.</p>{/snippet}
    <p class="note" style="margin:0 0 12px">Win it back: <b>2× practice coins for 10 minutes</b>, starting now.</p>
    <Buttons of={[{ t: 'No thanks', k: 'xclose' }, { t: 'Win it back', k: 'wbgo', pri: true }]} />
  </Popup>
{/snippet}

{#snippet coachOff()}
  <Popup title="You know the moves">
    {#snippet say()}<p>Play without the coach and I'll slip you a bonus now and then.</p>{/snippet}
    <Buttons of={[{ t: 'Stay in Coach', k: 'xclose' }, { t: 'Switch to Score', k: 'coachoff', pri: true }]} />
  </Popup>
{/snippet}

{#snippet picture(of: string, pot: string)}
  {#if of === 'chart'}
    <div class="iwht"><span>{#each 'HHSDHSSDHDSSHHD' as k}<i class="k{k}"></i>{/each}</span></div>
  {:else if of === 'pot'}
    <div class="iblk">{pot}</div>
  {:else}
    <div class="ichip" style:background={chipCol(['bj', 'prac', 'hist'].indexOf(of))}><Icon {of} /></div>
  {/if}
{/snippet}

{#snippet invitation({ isNew, rows, pot }: { isNew: boolean; rows: string[][]; pot: string })}
  <div class="stage">
    <div class="sign"><small>{isNew ? 'Welcome to' : 'Grand reopening'}</small>Casino Trainer{isNew ? '' : ' v2'}</div>
    <Manager mood="proud" px={128} />
  </div>
  <div class="wab">
    {#each rows as [of, name, text]}
      <div class="wr"><span>{@render picture(of, pot)}</span><div><b>{name}</b><small>{text}</small></div></div>
    {/each}
    <Buttons of={[{ t: 'Skip', k: 'welskip' }, { t: 'Show me', k: 'welgo', v: '0', pri: true }]} />
  </div>
{/snippet}

{#snippet tourOver({ isNew }: { isNew: boolean })}
  <Popup title={isNew ? "That's the tour" : "You've got it"}>
    {#snippet say()}<p>{isNew ? 'Now a quick warm-up: 10 hands and 3 payouts.' : 'Your table is ready.'}</p>{/snippet}
    <Buttons of={[{ t: isNew ? 'Start warm-up' : "Let's play", k: 'welend', pri: true }]} />
  </Popup>
{/snippet}

{#snippet notify({ v }: { v: string })}
  <div class="intro">
    <div class="ib"><Manager px={84} /></div>
    <div class="xh">Stay in the game</div>
    <p>The floor manager will give you a nudge when your streak is on the line.</p>
    <p class="note" style="margin:0 0 14px">To pick the moment, your streak, last practice, coins, shop items and time zone go to the app's server.</p>
    <Buttons of={[{ t: 'Skip', k: 'introskip', v }, { t: 'Continue', k: 'introon', v, pri: true }]} />
  </div>
{/snippet}

{#snippet homeScreen()}<HomeScreen />{/snippet}

{#snippet unsaved()}
  <Popup title="I can't save your game" mood="sad">
    {#snippet say()}<p>This phone is out of room, or this is a Private tab. Close the app now and you could lose what you win.</p>{/snippet}
    <p class="note" style="margin:0 0 14px">Free some space, or open the app from your Home Screen.</p>
    <Buttons of={[{ t: 'Got it', k: 'xclose', pri: true }]} />
  </Popup>
{/snippet}

<!-- The bonuses. How far each has got is in bonus.svelte.ts, and `outcome` says how it ended to a screen reader -->

{#snippet outcome(text: string)}<p class="heard" role="status">{bonus.step === 'done' ? text : ''}</p>{/snippet}

{#snippet scratch({ title, mood, amt }: { title: string; mood: string; amt: number })}
  {const open = $derived(bonus.step === 'done')}
  <Popup {title} {mood}>
    {#snippet say()}<p>Scratch all three panels.</p>{/snippet}
    <div class="scr" id="scr"><div class="sv">{#each [0, 1, 2] as _}<span>{pTxt(amt)}</span>{/each}</div><canvas id="scc"></canvas></div>
    <Buttons of={[{ t: open ? `Collect ${pTxt(amt)}` : 'Scratch, or tap to reveal', id: 'msok', k: open ? 'mscol' : 'scrgo', v: amt, pri: open }]} top={12} />
    {@render outcome(`You won ${pTxt(amt)}`)}
  </Popup>
{/snippet}

{#snippet goldChip({ title, amt }: { title: string; amt: number })}
  {const up = $derived(bonus.step === 'done')}
  <div class="xh">{title}</div>
  <p>A gold chip from the house.</p>
  <div class="gfelt">
    <button
      class={bonus.step === 'ready' ? 'gchip' : 'gchip gflp'}
      data-k={up ? 'mscol' : 'gflip'}
      data-v={amt}
      aria-label={up ? `Gold chip: ${pTxt(amt)}, tap to cash in` : 'Gold chip, tap to turn it over'}
    >
      {#if up}<b>{pTxt(amt)}</b>{:else}<span class="gfm">{@html fmFace('happy', 58)}</span>{/if}
    </button>
  </div>
  <p class="note" id="gnote" style="text-align:center;margin:8px 0 0">{up ? 'Tap again to cash in' : 'Tap the chip to turn it over'}</p>
  {@render outcome(`It's worth ${pTxt(amt)}`)}
{/snippet}

{#snippet prizeWheel({ title, mood, prizes }: { title: string; mood: string; prizes: number[] })}
  <Popup {title} {mood}>
    {#snippet say()}<p>Spin the bonus wheel. Every slice wins.</p>{/snippet}
    <PrizeWheel {prizes} />
    {#if bonus.step === 'done'}
      <Buttons of={[{ t: `Collect ${pTxt(bonus.won)}`, k: 'mscol', v: bonus.won, pri: true }]} top={12} />
    {:else}
      <Buttons of={[spin('mwspin')]} top={12} />
    {/if}
    {@render outcome(`You won ${pTxt(bonus.won)}`)}
  </Popup>
{/snippet}

{#snippet dailySpin({ prizes, fill }: { prizes: number[]; fill: (v: number, i: number) => string })}
  <Popup title="Daily spin" mood="wow">
    {#snippet say()}<p>5 right answers today earns a free spin.</p>{/snippet}
    <PrizeWheel {prizes} {fill} />
    {#if bonus.step === 'done'}
      <div id="dwres">
        <p style="text-align:center;font-size:18px;margin:12px 0 6px">
          <b>{pTxt(bonus.won)}</b>{#if bonus.won >= 25}{' 🎉'}{:else if bonus.near}{' '}<small class="note">so close…</small>{/if}
        </p>
        <Buttons of={[{ t: 'Re-spin £5', k: 'dwre' }, { t: 'Collect', k: 'dwcol', v: bonus.won, pri: true }]} />
      </div>
    {:else}
      <Buttons of={[{ t: 'Skip', k: 'dwskip', off: bonus.step !== 'ready' }, spin('dwspin')]} top={12} />
    {/if}
    {@render outcome(`You won ${pTxt(bonus.won)}`)}
  </Popup>
{/snippet}

{#snippet envelope({ title, days, amt }: { title: string; days?: number; amt: number })}
  <div class="xh">{title}</div>
  <div class={bonus.step === 'ready' ? 'env' : 'env open'} data-k="envopen">
    <div class="eflap"></div>
    <div class="ebody"></div>
    <div class="enote"><small><Manager px={30} /> From the floor manager</small><b>{days} days in a row.</b><span>Here's {pTxt(amt)} on the house.</span></div>
    <div class="eseal">G</div>
  </div>
  <p class="note" style="text-align:center;margin:10px 0 0" id="envtip" hidden={bonus.step === 'done'}>Tap the envelope</p>
  <Buttons of={[{ t: `Collect ${pTxt(amt)}`, id: 'msok', k: 'mscol', v: amt, pri: true }]} top={10} hidden={bonus.step !== 'done'} />
  {@render outcome(`Here's ${pTxt(amt)} on the house`)}
{/snippet}

{#snippet slot({ again }: { again?: boolean })}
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
        <Buttons of={[{ t: 'Pull', k: 'slpull', pri: true }]} />
      {:else if bonus.step === 'done'}
        {const collect = { t: `Collect ${pTxt(bonus.won)}`, k: 'mscol', v: bonus.won, pri: true }}
        <Buttons of={again ? [{ t: 'Pull again £5', k: 'slre' }, collect] : [collect]} top={0} />
      {:else}
        {const skip = $derived(bonus.step === 'skip')}
        <Buttons of={[{ t: skip ? 'Tap to skip' : 'Good luck…', k: skip ? 'fxskip' : undefined, off: bonus.step === 'busy', pri: true }]} />
      {/if}
    </div>
    {@render outcome(`${bonus.title}. ${bonus.text}`)}
  </Popup>
{/snippet}
