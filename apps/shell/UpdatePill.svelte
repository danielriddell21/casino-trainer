<!-- "New version ready": a pill under the header, between hands. When it comes is in update.svelte.ts -->
<script lang="ts">
  import { Manager } from '@casino/ui';
  import { update, updateNow } from './update.svelte.ts';
</script>

<div role="status" style="display:contents">
  {#if update.pill}
    <button class="dtoast fmt upd" onclick={updateNow}><Manager mood="happy" px={36} />New version ready. <u>Tap to update</u></button>
  {/if}
</div>
