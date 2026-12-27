<!-- A row with an on/off switch -->
<script lang="ts">
  import Label from '../../shared/ui/Label.svelte';
  let { on, name, about, k, v, off, isNew }: { on: boolean; name: string; about?: string; k: string; v: string; off?: boolean; isNew?: boolean } = $props();
</script>

<div class={off ? 'srw dis' : 'srw'}>
  <Label {name} {about} {isNew} />
  <button class={on ? 'sw on' : 'sw'} role="switch" aria-checked={on} aria-label={name} disabled={off} data-k={k} data-v={v}></button>
</div>
