<!-- A few choices side by side, with the current one lit. `id` is the setting, and `k` what a tap does when it isn't a plain setting -->
<script lang="ts">
  let { id, of, value, k = 'sv' }: { id: string; of: string[][]; value: string; k?: string } = $props();
</script>

<div class="pls">{#each of as [v, t]}<button data-k={k} data-v={k === 'sv' ? `${id}|${v}` : v} class={value === v ? 'on' : undefined}>{t}</button>{/each}</div>
