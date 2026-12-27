<!-- The slim bar during a run: what it is, how it is going, and today's goal -->
<script lang="ts">
  import GoalRing from './GoalRing.svelte';
  let { of } = $props();
</script>

{#if of.stop}<button class="pstop" data-k="prstop" aria-label="Stop">✕</button>{/if}
<span class="pttl">
  <b>{of.title}</b>
  {#if of.pips}
    <span class="ppips">{#each of.pips as look}<i class={look}></i>{/each}</span>
  {:else}
    <span class={of.hurry ? 'prun hot' : 'prun'}>
      {#if of.lives !== undefined}{'❤'.repeat(of.lives)}<span style="opacity:.3">{'❤'.repeat(3 - of.lives)}</span>{/if}{of.text}
    </span>
  {/if}
</span>
{#if of.hot}<span class="dhot">🔥×2 · {of.hot}</span>{/if}
{#if of.gold}<span class="dhot" style="color:var(--spark)">✨×5</span>{/if}
<GoalRing of={of.goal} />
