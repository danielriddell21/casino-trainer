<!-- Cut the Deck: the question on top, the lives, and what flies up under them. With Animations off, one lies still over two buttons -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { isRed } from '@casino/rules';
  import Cards from '../Cards.svelte';
  import { CUT_LIVES, cutCovers, type Flyer } from './cut.ts';
  import { cutName, CutPlay } from './play.ts';
  import type { Run } from '../run.svelte.ts';
  let { run }: { run: Run } = $props();

  let air: HTMLElement;
  let blade: SVGPathElement | undefined = $state();
  let play: CutPlay | undefined = $state.raw();
  const at: Record<number, HTMLElement> = {};
  const now = $derived.by(() => {
    if (!play) return null;
    void play.screen.now;
    const { cut } = play;
    return { ask: cut.ask, asked: cut.asked, air: [...cut.air], lives: cut.lives, halves: [...play.halves], said: play.said };
  });
  const bet = $derived(now?.ask.bet ?? '');
  const name = $derived(bet && cutName(bet).toLowerCase());
  const rest = $derived(bet && [cutCovers(bet), 'let the rest fall'].filter(Boolean).join(', '));

  const place = (f: Flyer) => `translate(${f.x.toFixed(1)}px,${f.y.toFixed(1)}px) rotate(${f.turn.toFixed(1)}deg)`;
  /* moved by hand every frame, so nothing is drawn again for it */
  function put() {
    play?.cut.air.forEach(f => {
      if (at[f.id]) at[f.id].style.transform = place(f);
    });
    blade?.setAttribute('d', play?.blade() ?? '');
  }

  onMount(() => {
    const mine = new CutPlay(run, air.clientWidth, air.clientHeight);
    play = mine;
    const sized = new ResizeObserver(() => {
      mine.size(air.clientWidth, air.clientHeight);
      put();
    });
    sized.observe(air);
    const stop = run.loop(dt => {
      mine.step(dt);
      put();
    });
    return () => {
      stop();
      sized.disconnect();
    };
  });

  /* the finger. A phone tells of several places at once when it moves fast */
  function where(e: PointerEvent) {
    const box = air.getBoundingClientRect(), size = box.width / air.clientWidth || 1;
    return { x: (e.clientX - box.left) / size, y: (e.clientY - box.top) / size };
  }
  function down(e: PointerEvent) {
    if (e.button || !e.isPrimary) return;
    air.setPointerCapture(e.pointerId);
    play?.down(where(e));
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary || !e.buttons) return;
    const all = e.getCoalescedEvents?.() ?? [];
    play?.move((all.length ? all : [e]).map(where));
  }
  const up = () => play?.up();
</script>

{#snippet what(f: Flyer)}
  {#if f.cards}
    <span class="cd-hand"><Cards cards={f.cards} high={59} /></span>
  {:else}
    <span class={['cd-ball', f.n === 0 && 'cd-zero', isRed(f.n ?? 0) && 'cd-red']}>{f.n}</span>
  {/if}
{/snippet}

<div class={['cd', run.calm && 'cd-calm']}>
  <div class="cd-top">
    <div class={['cd-ask', bet && 'cd-bet']} aria-live="polite">
      {#key now?.asked}
        <div class="cd-in">
          {#if bet}
            <div class="cd-t">Slice what {name} covers</div>
            <div class="cd-s">{rest[0].toUpperCase()}{rest.slice(1)}</div>
          {:else if now?.ask.up}
            <div class="cd-words">
              <div class="cd-t">Slice what you’d hit</div>
              <div class="cd-s">Let the hands to stand on fall</div>
            </div>
            <span class="cd-d">Dealer</span>
            <Cards cards={[now.ask.up]} high={62} />
          {/if}
        </div>
      {/key}
    </div>
    <div class="cd-lives" role="img" aria-label="{now?.lives ?? CUT_LIVES} of {CUT_LIVES} lives left">
      {#each { length: CUT_LIVES }, i}<span class={['chip c5', i >= (now?.lives ?? CUT_LIVES) && 'cd-gone']}>£5</span>{/each}
    </div>
  </div>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="cd-air" bind:this={air} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    {#each now?.air ?? [] as f (f.id)}
      <div class="cd-fly" data-id={f.id} bind:this={at[f.id]} style:transform={place(f)}>{@render what(f)}</div>
    {/each}
    {#each now?.halves ?? [] as x (x.flyer.id)}
      <div class="cd-fly cd-cut" style:transform="translate({x.flyer.x}px,{x.flyer.y}px)">
        {#each ['cd-one', 'cd-two'] as side}
          <div class="cd-half" style:rotate="{x.angle}deg">
            <div class={side}><div style:rotate="{x.flyer.turn - x.angle}deg">{@render what(x.flyer)}</div></div>
          </div>
        {/each}
        <b class={['cd-pts', !x.ok && 'cd-bad']}>{#if !x.ok}✗{:else if x.many > 1}{x.many} in one!{:else}+100{/if}</b>
      </div>
    {/each}
    <svg class="cd-blade" aria-hidden="true"><path bind:this={blade} /></svg>
  </div>
  <div class="cd-foot">
    <div class={['cd-said', now?.said && (now.said.ok ? 'cd-ok' : 'cd-bad')]} aria-live="polite">
      {#if now?.said}<span>{now.said.ok ? '✓' : '✗'} {now.said.text}</span>{:else}{run.g === 'bj' ? 'Slice the hands to hit' : 'Swipe through them'}{/if}
    </div>
    {#if run.calm}
      <div class="row2 cd-say">
        <button class="btn" onclick={() => play?.say(false)}>Let it fall</button>
        <button class="btn pri" onclick={() => play?.say(true)}>Slice</button>
      </div>
    {/if}
  </div>
</div>
