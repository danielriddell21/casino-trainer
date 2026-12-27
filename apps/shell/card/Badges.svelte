<!-- Every badge, and what the picked one is for -->
<script lang="ts">
  import Head from './Head.svelte';
  import Pin from './Pin.svelte';
  import Progress from './Progress.svelte';
  let { on } = $props();
</script>

<Head small="Your badges" big={on.count} sub />
<div class="pa">
  <div class="pcg" style="--n:{Math.ceil(on.all.length / 6)}">
    {#each on.all as b, i}
      <button data-k="pcp" data-v={i} class="pin{b.got ? ' got' : ''}{b === on.open ? ' sel' : ''}" aria-label="{b.name}{b.got ? ', earned' : ''}">
        <span>{b.icon}</span>
      </button>
    {/each}
  </div>
</div>
<div class="pb">
  <div class="pct">
    {#if on.open.got}<Pin id="b{on.open.name}" on={on.pinned} />{/if}
    <b>{on.open.name}{on.open.got ? ' ✓' : ''}</b>
    <p>{on.open.about}{on.far ? ` · ${on.far.text}` : ''}</p>
    {#if on.far}<Progress part={on.far.part} />{/if}
  </div>
</div>
