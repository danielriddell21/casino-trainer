<!-- Where every popup opens. xmod() and xclose() in core.ts show and hide it -->
<script lang="ts">
  import { popup, popupNow } from '../shared/popup.svelte.ts';
</script>

<div class="cmod" id="xmod" hidden>
  <div>
    <div class="xb">
      {#key popup.now}
        {const now = popupNow()}
        {#if now}{@render now.what(now.props)}{/if}
      {/key}
    </div>
  </div>
</div>
