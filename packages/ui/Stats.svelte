<!-- The three figures over a table: what each one is, and how it looks -->
<script lang="ts">
  let { of, id }: { of: { v: string; t: string; look?: string }[]; id: string } = $props();
</script>

<div class="sbar" {id}>
  {#each of as s}<div><b class={s.look}>{s.v}</b>{s.t}</div>{/each}
</div>
