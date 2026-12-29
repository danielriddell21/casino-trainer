/* Where everything on the Snake Eyes felt is drawn. A square is 40 wide, and held sideways the felt lies on its side: across becomes down */
import { isRed, isRedSuit } from '@casino/rules';
import { SNAKE_TALL, SNAKE_WIDE, type Snake, type SnakeFood, type SnakeSpot, type SnakeWay } from './snake.ts';

const SQUARE = 40;
const CHIPS = [5, 10, 25, 2];

/* a swipe on a felt that lies on its side, as the snake knows it */
const TURNED: Record<SnakeWay, SnakeWay> = { up: 'left', left: 'up', down: 'right', right: 'down' };
export function snakeSwiped(way: SnakeWay, side: boolean) {
  return side ? TURNED[way] : way;
}

export interface SnakeLook {
  wide: number;
  tall: number;
  line: string;
  head: SnakeSpot;
  chips: { x: number; y: number; worth: number }[];
  food: { food: SnakeFood; x: number; y: number }[];
  dizzy: boolean;
}

/* t: how far each piece is on its way to its square, from 0 to 1 */
export function snakeLook(s: Snake, t: number, side: boolean): SnakeLook {
  const at = ([x, y]: SnakeSpot): SnakeSpot => {
    const across = (x + 0.5) * SQUARE;
    const down = (y + 0.5) * SQUARE;
    return side ? [down, across] : [across, down];
  };
  const now = s.body.map((to, i): SnakeSpot => {
    const was = s.from[i] ?? s.from.at(-1) ?? to;
    return at([was[0] + (to[0] - was[0]) * t, was[1] + (to[1] - was[1]) * t]);
  });
  /* the line under the chips goes through the middle of each square, so it keeps its corners */
  const line = [now[0], ...s.body.slice(1).map(at), now.at(-1) as SnakeSpot];
  return {
    wide: (side ? SNAKE_TALL : SNAKE_WIDE) * SQUARE,
    tall: (side ? SNAKE_WIDE : SNAKE_TALL) * SQUARE,
    line: `M${line.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')}`,
    head: now[0],
    chips: now.slice(1).map(([x, y], i) => ({ x, y, worth: CHIPS[i % CHIPS.length] })),
    food: s.food.map(food => {
      const [x, y] = at(food.at);
      return { food, x, y };
    }),
    dizzy: !!s.over,
  };
}

export function snakeBall(n: number) {
  if (n === 0) return '#1d8a4b';
  return isRed(n) ? '#b8222d' : '#17171a';
}

export function snakeInk(food: SnakeFood) {
  return food.card && isRedSuit(food.card) ? '#c8202f' : '#1b1b1b';
}
