/* One screen's redraw. What the app keeps (the table, the rounds, the shop) is plain data that changes in place, so a component reads
   screen.now first and works out everything it shows from there: {#each rows as row} with rows = $derived((screen.now, ...)).
   redraw() is finished when it returns, so the code after it can measure or animate what is on the page. */
import { flushSync } from 'svelte';

export class Screen {
  #times = $state(0);
  /* 0 until it is first drawn: a page nobody has opened yet can stay empty */
  get now() {
    return this.#times;
  }
  redraw() {
    this.#times++;
    flushSync();
  }
}
