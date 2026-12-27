<!-- Popups at a table with friends -->
<script module lang="ts">
  import { Buttons, Popup } from '@casino/ui';

  export { join, leaveTable, vote };
</script>

{#snippet join({ name, bad, code }: { name: string; bad: string; code: string })}
  <Popup id={bad ? 'frbad' : undefined} title={bad || 'Join a table'} mood={bad ? 'sad' : 'happy'}>
    {#snippet say()}<p>{bad ? 'Check with your friend, then try again.' : `Type the 5-letter code from your friend. You join as ${name}.`}</p>{/snippet}
    <input
      id="frc"
      class="frc"
      maxlength="5"
      autocomplete="off"
      autocapitalize="characters"
      autocorrect="off"
      spellcheck="false"
      aria-label="Table code"
      aria-invalid={!!bad}
      value={code}
    />
    <Buttons of={[{ t: 'Cancel', k: 'xclose' }, { t: 'Join', k: 'frgo', pri: true }]} />
  </Popup>
{/snippet}

{#snippet leaveTable({ g, game }: { g: string; game: string })}
  <Popup title="Leave your table?">
    {#snippet say()}<p>Only the host can move the table to {game}. To play it now, leave first.</p>{/snippet}
    <Buttons of={[{ t: 'Stay', k: 'xclose' }, { t: 'Leave table', k: 'frout', v: g, pri: true }]} />
  </Popup>
{/snippet}

{#snippet vote({ host, game, yes, all }: { host: boolean; game: string; yes: number; all: number })}
  <Popup title={host ? 'Asking your friends' : `Change to ${game}?`}>
    {#snippet say()}<p>{host ? `More than half have to say yes to ${game}.` : 'The host wants to change game. Chips you have down come back.'}</p>{/snippet}
    <!-- friends.ts counts the seconds down -->
    <div class="frvote"><b>{yes} of {all} said yes</b><i></i></div>
    {#if host}
      <Buttons of={[{ t: 'Cancel', k: 'frstay' }]} />
    {:else}
      <Buttons of={[{ t: 'No, stay', k: 'frno' }, { t: 'Yes, change', k: 'fryes', pri: true }]} />
    {/if}
  </Popup>
{/snippet}
