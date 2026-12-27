<!-- A few choices side by side, with the current one lit. `k` is what a tap does, and `id` the setting it is for, where one `k` serves many -->
<script lang="ts">
  let { of, value, k = 'sv', id, box, look, style }: { of: string[][]; value: string; k?: string; id?: string; box?: string; look?: string; style?: string } = $props();
</script>

<div class={['pls', look]} id={box} {style}>{#each of as [v, t]}<button data-k={k} data-v={id ? `${id}|${v}` : v} class={value === v ? 'on' : undefined}>{t}</button>{/each}</div>
