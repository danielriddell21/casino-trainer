<!-- The left side of a row in a list: its name and, under it, a few words about it -->
<script lang="ts">
  let { name, about, isNew }: { name: string; about?: string; isNew?: boolean } = $props();
</script>

<div class="l"><b>{name}</b>{#if isNew}<i class="pill">Experimental</i>{/if}{#if about}<small>{about}</small>{/if}</div>
