<!-- One playing card, as faces() in cards.ts describes it. `lone` leaves the small suit out of its corner -->
<script lang="ts">
  let { face } = $props();
</script>

<div class={face.look}>{#if face.r}<span class="cr">{face.r}{#if !face.lone}<br />{face.s}{/if}</span><span class="cs">{face.s}</span>{/if}</div>
