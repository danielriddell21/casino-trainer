<!-- What the Snake Eyes cabinet shows: the snake playing by itself, always towards the right number -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { motionOff, rnd } from '@casino/state';
  import Felt from './Felt.svelte';
  import { snakeAuto, snakeEat, snakeStart, snakeStep } from './snake.ts';
  import { snakeLook } from './view.ts';

  const STEP = 260;
  let snake = snakeStart('rl', rnd);
  let look = $state.raw(snakeLook(snake, 1, false));

  onMount(() => {
    if (motionOff()) return undefined;
    let last = performance.now();
    let id = 0;
    function frame(now: number) {
      const part = (now - last) / STEP;
      if (part >= 1) {
        last = now;
        snakeAuto(snake);
        const food = snakeStep(snake);
        if (food) snakeEat(snake, food);
        if (snake.over || snake.body.length > 14) snake = snakeStart('rl', rnd);
      }
      look = snakeLook(snake, Math.min(1, (now - last) / STEP), false);
      id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  });
</script>

<Felt {look} />
