<!-- The pictures on the bottom bar: a game, or Practice or History -->
<script lang="ts">
  let { of }: { of: string } = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true">
  {#if of === 'bj'}
    <rect class="f" x="4" y="5" width="10" height="14" rx="1.8" transform="rotate(-12 9 12)" />
    <rect x="10" y="5" width="10" height="14" rx="1.8" transform="rotate(10 15 12)" />
    <path d="M15 9.3l2 2.9-2 2.9-2-2.9z" transform="rotate(10 15 12)" fill="currentColor" />
  {:else if of === 'rl'}
    <circle class="f" cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="3.6" />
    <path d="M12 3v5.4M12 15.6V21M3 12h5.4M15.6 12H21M5.6 5.6l3.8 3.8M14.600 14.600l3.800 3.800M18.400 5.600l-3.800 3.800M9.400 14.600l-3.800 3.800" />
  {:else if of === 'prac'}
    <circle class="f" cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.3" fill="currentColor" />
  {:else if of === 'hist'}
    <path d="M3.5 12a8.500 8.500 0 1 0 2.800-6.300L3.500 8.200" />
    <path d="M3.500 3.800v4.400h4.400M12 7.500V12l3.200 2" />
  {/if}
</svg>
