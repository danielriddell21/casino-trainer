<!-- Your own £2 colour: the chip set's, or one you pick -->
<script lang="ts">
  import { c2Look, C2S } from '@casino/state';
  import { Label } from '@casino/ui';
  let { on } = $props();
</script>

<div class="srw">
  <Label name="Your £2" about={on.matches ? 'Matches your chip set' : ''} />
  <div class="sws">
    {#each C2S as [c, name], i}
      <button
        data-k="sv"
        data-v="s_c2|{c}"
        aria-label={i ? name : 'Match the chip set'}
        style={on && c2Look(c)}
        class={on.value.s_c2 === c ? 'on' : undefined}
      ></button>
    {/each}
  </div>
</div>
