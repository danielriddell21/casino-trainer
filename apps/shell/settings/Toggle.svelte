<!-- An on/off setting. `moves` marks one that has nothing to do while animations are off -->
<script lang="ts">
  import Switch from './Switch.svelte';
  let { v, id, name, about, moves, isNew }: { v: any; id: string; name: string; about?: string; moves?: boolean; isNew?: boolean } = $props();
  const [yes, no] = $derived(id === 'r_das' ? ['1', '0'] : ['on', 'off']);
  const on = $derived(v[id] === yes), off = $derived(!!moves && v.s_anim === 'off');
</script>

<Switch on={on && !off} {name} about={off ? 'Needs animations on' : about} k="sv" v="{id}|{on ? no : yes}" {off} {isNew} />
