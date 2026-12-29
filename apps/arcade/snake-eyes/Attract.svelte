<!-- What the Snake Eyes cabinet shows: the snake playing by itself, always after the right thing to eat -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { rnd } from '@casino/state';
  import { clock } from '../input.ts';
  import Felt from './Felt.svelte';
  import { snakeAuto, snakeEat, snakeStart, snakeStep } from './snake.ts';
  import { snakeLook } from './view.ts';
  let { still, g }: { still: boolean; g: string } = $props();

  const STEP = 0.26; // seconds a square
  const LONG = 14; // then it starts again
  let look = $state.raw(untrack(() => snakeLook(snakeStart(g, rnd), 1, false)));

  $effect(() => {
    let snake = snakeStart(g, rnd);
    let part = 1;
    look = snakeLook(snake, 1, false);
    if (still) return;
    return clock(() => true, dt => {
      part += dt / STEP;
      if (part >= 1) {
        part = 0;
        snakeAuto(snake);
        const food = snakeStep(snake);
        if (food) snakeEat(snake, food);
        if (snake.over || snake.body.length > LONG) snake = snakeStart(g, rnd);
      }
      look = snakeLook(snake, part, false);
    });
  });
</script>

<Felt {look} />
