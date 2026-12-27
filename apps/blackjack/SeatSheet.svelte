<!-- The sheet that opens from a seat. What is on it is a snippet from Sheets.svelte here, or from friends/Sheet.svelte -->
<script lang="ts">
  import { Sheet } from '@casino/ui';
  import { seatSheet, seatSheetNow } from './blackjack.ts';
  const open = $derived((seatSheet.now, seatSheetNow()));
</script>

<Sheet id="seatpop" name="Seat" hidden>{#if open}{@render open.what(open.props)}{/if}</Sheet>
