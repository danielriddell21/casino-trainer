<!-- Reminders, where the phone can show them. daily.ts signs up for them -->
<script lang="ts">
  import { Label } from '@casino/ui';
  import Switch from './Switch.svelte';
  let { on }: { on: '' | 'home' | 'on' | 'off' } = $props();
</script>

{#if on === 'home'}
  <div class="srw"><Label name="Reminders" about="Open the Home Screen app to turn these on" /></div>
{:else if on}
  <Switch on={on === 'on'} name="Reminders" about="Sends your streak, last practice, coins, shop items and time zone" k={on === 'on' ? 'pkoff' : 'pkon'} v="" />
{/if}
