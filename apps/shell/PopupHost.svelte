<!-- Where every popup opens. xmod() and xclose() in core.ts show and hide it, and while it is open it holds the focus -->
<script lang="ts">
  import { popup, popupNow } from '@casino/state';
  import { holdFocus } from '@casino/ui';
  let host: HTMLElement, before: Element | null = null;

  /* a popup is drawn just before it shows, and can take the focus itself as it does: what had it has to be noted here */
  $effect(() => {
    if (popup.now && host.hidden && !host.contains(document.activeElement)) before = document.activeElement;
  });
  function hold(box: HTMLElement) {
    const host = box.parentElement!;
    let free: (() => void) | null = null;
    const shown = new MutationObserver(() => {
      if (host.hidden === !free) return;
      if (free) {
        free();
        free = null;
      } else free = holdFocus(box, before);
    });
    shown.observe(host, { attributes: true, attributeFilter: ['hidden'] });
  }
</script>

<div class="cmod" id="xmod" hidden bind:this={host}>
  <div role="dialog" aria-modal="true" tabindex="-1" {@attach hold}>
    <div class="xb">
      {#key popup.now}
        {const now = popupNow()}
        {#if now}{@render now.what(now.props)}{/if}
      {/key}
    </div>
  </div>
</div>
