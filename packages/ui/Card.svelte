<!-- One playing card, as faces() in cards.ts describes it -->
<script lang="ts">
  let { face } = $props();
</script>

<div class={face.look}>{#if face.r}<span class="cr">{face.r}<br />{face.s}</span><span class="cs">{face.s}</span>{/if}</div>
