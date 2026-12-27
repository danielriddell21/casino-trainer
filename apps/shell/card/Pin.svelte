<!-- Puts a badge or a trophy on the front of the card, or takes it off -->
<script lang="ts">
  let { id, on }: { id: string; on: boolean } = $props();
</script>

<button class="pcpn" data-k="pin" data-v={id} aria-pressed={on}>{on ? 'Unpin' : 'Pin'}</button>
