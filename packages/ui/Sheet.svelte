<!-- The sheet every part slides up from the bottom, with the pill that says it can be pulled down. swipes.ts closes it, and in career mode map.ts -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  let { id, name, hidden, children }: { id: string; name?: string; hidden?: boolean; children: Snippet } = $props();
</script>

<div class="sheet" {id} {hidden}>
  <div class="sh" role="dialog" aria-label={name}>
    <div class="sgrab"></div>
    {@render children()}
  </div>
</div>
