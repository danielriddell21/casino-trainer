<!-- Moving your progress to another phone, and starting again. Each asks in its own place first -->
<script lang="ts">
  import Label from '../../shared/ui/Label.svelte';
  import Manager from '../../shared/ui/Manager.svelte';
  let { ask, code }: { ask: string; code: string } = $props();
</script>

{#if ask === 'paste'}
  <div class="ask">
    <Label name="Paste your code" about="It replaces everything on this phone" />
    <textarea id="pxt" placeholder="CT1.…" aria-label="Your code"></textarea>
    <p id="pxe" class="note" style="color:var(--red);margin:0 0 8px" hidden>That code doesn't look right. Copy it again.</p>
    <div class="row2"><button class="btn" data-k="setask">Cancel</button><button class="btn" data-k="pxload">Load it</button></div>
  </div>
{:else if ask === 'copy'}
  <div class="ask">
    <Label name="Your code" about="Copy all of it, then paste it on the other phone" />
    <textarea id="pxt" readonly aria-label="Your code" value={code}></textarea>
    <div class="row2"><button class="btn" data-k="setask">Done</button></div>
  </div>
{:else}
  <div class="srw"><Label name="Move my progress" /><button class="btn" data-k="pxout">Copy</button><button class="btn" data-k="setask" data-v="paste">Paste</button></div>
{/if}
{#if ask === 'reset'}
  <div class="ask">
    <div class="fmsay"><Manager mood="sad" px={56} /><div class="fmb"><p>Everything goes: stats, streak, badges, history and your shop items. You start again with £200. There's no undo.</p></div></div>
    <div class="row2"><button class="btn" data-k="setask">Keep it all</button><button class="btn danger" data-k="resets">Reset</button></div>
  </div>
{:else}
  <div class="srw"><Label name="Start again" about="Clears everything, back to £200" /><button class="btn" data-k="setask" data-v="reset">Reset</button></div>
{/if}
