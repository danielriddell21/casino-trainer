<!-- Popups at a table with friends -->
<script module lang="ts">
  import Popup from '../shared/ui/Popup.svelte';

  export { join, leaveTable, vote };
</script>

{#snippet join({ name, bad })}
  <Popup title="Join a table">
    {#snippet say()}<p>Type the 5-letter code from your friend. You join as {name}.</p>{/snippet}
    <input id="frc" class="frc" maxlength="5" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Table code" />
    <p class="note b frbad" hidden={!bad}>{bad}</p>
    <div class="row2"><button class="btn" data-k="xclose">Cancel</button><button class="btn pri" data-k="frgo">Join</button></div>
  </Popup>
{/snippet}

{#snippet leaveTable({ g, game })}
  <Popup title="Leave your table?">
    {#snippet say()}<p>Only the host can move the table to {game}. To play it now, leave first.</p>{/snippet}
    <div class="row2"><button class="btn" data-k="xclose">Stay</button><button class="btn pri" data-k="frout" data-v={g}>Leave table</button></div>
  </Popup>
{/snippet}

{#snippet vote({ host, game, yes, all })}
  <Popup title={host ? 'Asking your friends' : `Change to ${game}?`}>
    {#snippet say()}<p>{host ? `More than half have to say yes to ${game}.` : 'The host wants to change game. Chips you have down come back.'}</p>{/snippet}
    <!-- friends.ts counts the seconds down -->
    <div class="frvote"><b>{yes} of {all} said yes</b><i></i></div>
    {#if host}
      <button class="btn" data-k="frstay" style="width:100%">Cancel</button>
    {:else}
      <div class="row2"><button class="btn" data-k="frno">No, stay</button><button class="btn pri" data-k="fryes">Yes, change</button></div>
    {/if}
  </Popup>
{/snippet}
