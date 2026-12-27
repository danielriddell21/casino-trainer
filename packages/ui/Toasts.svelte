<!-- The short messages that drop in from the top and leave by themselves -->
<script lang="ts">
  import { toasts } from '@casino/state';
  import Manager from './Manager.svelte';
  /* under the ones that are already there */
  const stack = (el: HTMLElement) => {
    const room = [...document.querySelectorAll<HTMLElement>('.dtoast')].reduce((sum, x) => (x === el ? sum : sum + Math.max(54, x.offsetHeight + 8)), 0);
    if (room) el.style.marginTop = `${room}px`;
  };
</script>

<div role="status" style="display:contents">
  {#each toasts.now as t (t)}
    {#if t.banner}
      <button class="rbn" data-k="riskgo">
        <Manager mood="sad" px={52} />Psst… your <b>{t.banner.days}-day streak</b> ends at midnight. <b>{t.banner.left} right answers</b> or the warm-up saves it.
      </button>
    {:else}
      <div
        class="dtoast fmt"
        style:border-color={t.gold ? 'var(--gold)' : undefined}
        style:color={t.gold ? 'var(--gold)' : undefined}
        style:animation-delay={t.long ? '0s,4.4s' : undefined}
        {@attach stack}
      >
        <Manager mood={t.mood} px={36} />{t.text}
      </div>
    {/if}
  {/each}
</div>
