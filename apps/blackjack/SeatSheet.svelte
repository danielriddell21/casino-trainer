<!-- The sheet that opens from a seat. What is on it is a snippet from Sheets.svelte here, or from friends/Sheet.svelte -->
<script lang="ts">
  import { seatSheet, seatSheetNow } from './blackjack.ts';
  const open = $derived((seatSheet.now, seatSheetNow()));
</script>

<div class="sheet" id="seatpop" hidden>
  <div class="sh spc" style="padding-bottom:20px">{#if open}{@render open.what(open.props)}{/if}</div>
</div>
