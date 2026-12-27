<!-- On the table with friends: its code, and the seconds left when something is waiting for someone. Tapped, it opens the sheet -->
<script lang="ts">
  import { ticks, ticksNow } from './friends.ts';
  const on = $derived((ticks.now, ticksNow()));
</script>

<button id="frbar" data-k="frsheet" aria-label="Table {on.code}"><b>{on.code}</b>{#if on.left}<i class={on.hurry ? 'low' : undefined}>{on.left}</i>{/if}</button>
