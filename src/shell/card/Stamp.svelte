<!-- One day of the streak: stamped, a gift day, or still to come. `big` ones can be tapped -->
<script lang="ts">
  let { day, big }: { day: any; big?: boolean } = $props();
</script>

{#snippet face()}{#if day.gift}{day.gift}<em>{day.d}</em>{:else if day.on}<b style="--a:{((day.d * 47) % 31) - 15}deg">♠</b>{:else}{day.d}{/if}{/snippet}

{#if big}
  <button data-k="pcp" data-v={day.d} class="{day.look}{day.open ? ' sel' : ''}" aria-label="Day {day.d}{day.on ? ', stamped' : ''}{day.gift ? ', gift' : ''}">{@render face()}</button>
{:else}
  <i class={day.look}>{@render face()}</i>
{/if}
