<!-- Snake Eyes, the game. Upright, the question is above the felt; sideways, beside it. With Animations off there is no felt to cross:
     the same things to eat are buttons, and the tail stands in a row under them -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { info } from '@casino/rules';
  import Felt from './Felt.svelte';
  import { snakeEat, snakePace, snakeStart, snakeStep, snakeTurn, type SnakeBite, type SnakeFood, type SnakeWay } from './snake.ts';
  import { snakeBall, snakeInk, snakeLook, snakeSwiped } from './view.ts';
  import type { Run } from '../run.ts';
  let { run }: { run: Run } = $props();

  const DIZZY = 900; // how long a crash is looked at before the end card
  const SAID = 2600; // how long the coach's words stay while the snake moves

  // svelte-ignore state_referenced_locally
  const snake = snakeStart(run.g, n => run.rnd(n));
  let box: HTMLElement;
  let wide = $state(0);
  let tall = $state(0);
  const side = $derived(wide > tall);
  let going = $state(false);
  let begun = $state(false);
  let said = $state('');
  let part = 1; // of the step under way
  let meal: SnakeFood | undefined;
  let quiet = 0;
  let dizzy = 0;
  let drawn = $state.raw({ ...snake });
  let at = $state(1);
  const look = $derived(snakeLook(drawn, at, side));
  const total = $derived(info(drawn.hand).t);

  function draw() {
    drawn = { ...snake };
    at = Math.min(1, part);
  }

  /* what the coach says about a mistake or a 21 */
  function words(bite: SnakeBite) {
    if (run.g === 'rl') return bite.what === 'wrong' ? `After ${snake.on} comes ${bite.next}` : '';
    if (!bite.hand) return '';
    const made = info(bite.hand).t;
    return made === 21 ? '21! New hand' : `${made} is over 21. New hand`;
  }

  function eat(food: SnakeFood) {
    const bite = snakeEat(snake, food);
    if (bite.points) run.points(bite.points);
    if (bite.what === 'right') run.credit(true);
    if (bite.what === 'wrong') run.credit(false, run.g === 'rl' ? 'Neighbours' : undefined);
    const now = words(bite);
    if (now || run.calm) {
      said = now;
      quiet = SAID;
    }
    if (snake.over) dizzy = DIZZY;
  }

  /* the head is seen to reach what it eats halfway into the square */
  function eatNow() {
    if (!meal || part < 0.5) return;
    const food = meal;
    meal = undefined;
    eat(food);
  }

  function frame(ms: number) {
    if (quiet > 0) {
      quiet -= ms;
      if (quiet <= 0) said = '';
    }
    if (dizzy > 0) {
      dizzy -= ms;
      if (dizzy <= 0) run.over();
      return;
    }
    if (!going) return;
    part += ms / snakePace(snake);
    eatNow();
    if (part >= 1 && !snake.over) {
      part = Math.min(part - 1, 0.5);
      meal = snakeStep(snake);
      if (snake.over) {
        part = 1;
        dizzy = DIZZY;
      }
    }
    draw();
  }

  function swiped(way: SnakeWay) {
    if (run.calm || run.paused || snake.over) return;
    snakeTurn(snake, snakeSwiped(way, side));
    begun = true;
    going = true;
  }

  function pick(food: SnakeFood) {
    if (snake.over || run.paused) return;
    eat(food);
    draw();
    if (snake.over) run.over();
  }

  onMount(() => {
    if (run.calm) return undefined;
    const stop = [run.loop(box, frame), run.swipes(box, swiped)];
    return () => stop.forEach(end => end?.());
  });

  /* back from a pause it waits for a swipe, so nobody returns to a wall */
  $effect(() => {
    if (run.paused) going = false;
  });

  const hint = $derived.by(() => {
    if (said) return said;
    if (run.calm) return run.g === 'bj' ? 'Tap a card to eat it' : 'Tap a number to eat it';
    if (going) return '';
    return begun ? 'Swipe to carry on' : 'Swipe to start';
  });
</script>

{#snippet food(f: SnakeFood)}
  {#if f.card}<b style:color={snakeInk(f)}>{f.card.r}<small>{f.card.s}</small></b>{:else}<b class="snk-ball" style:background={snakeBall(f.n as number)}>{f.n}</b>{/if}
{/snippet}

<div class="snk" class:side bind:this={box} bind:clientWidth={wide} bind:clientHeight={tall}>
  <div class="snk-ask">
    {#if run.g === 'bj'}
      <div class="snk-hand">
        <small>You</small>
        <div class="snk-cards" style:--n={drawn.hand.length}>
          {#each drawn.hand as c}<b class:red={'♥♦'.includes(c.s ?? '')}>{c.r}<small>{c.s}</small></b>{/each}
        </div>
      </div>
      <strong class="snk-total">{total}</strong>
      <div class="snk-need"><small>Need {21 - total}</small><b>Eat to exactly 21</b></div>
    {:else}
      <div class="snk-wheel"><b>Eat your way round the wheel</b><span>You’re on {drawn.on}. Next is…</span></div>
    {/if}
  </div>
  {#if run.calm}
    <div class="snk-calm">
      <div class="snk-picks">
        {#each drawn.food as f (f.id)}<button type="button" onclick={() => pick(f)} aria-label={f.card ? `${f.card.r}${f.card.s}` : `${f.n}`}>{@render food(f)}</button>{/each}
      </div>
      <p>Tail: {drawn.body.length - 1} {drawn.body.length === 2 ? 'chip' : 'chips'}</p>
    </div>
  {:else}
    <Felt {look} />
  {/if}
  <p class="snk-hint" class:on={hint} role="status">{hint}</p>
</div>
