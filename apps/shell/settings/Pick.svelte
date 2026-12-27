<!-- A setting with a few choices, closed until it is tapped -->
<script lang="ts">
  import { Pills } from '@casino/ui';
  import Row from './Row.svelte';
  let { on, id, name, of, about, k, value }: { on: any; id: string; name: string; of: string[][]; about?: string; k?: string; value?: string } = $props();
  const now = $derived(value ?? on.value[id]);
</script>

<Row {on} k={id} {name} value={of.find(o => o[0] === now)?.[1] ?? now}>
  <div class="op">{#if about}<small>{about}</small>{/if}<Pills id={k ? undefined : id} {of} value={now} {k} /></div>
</Row>
