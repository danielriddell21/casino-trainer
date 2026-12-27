<!-- A floor manager in one of nine moods, the equipped one unless `who` says otherwise. The drawings are in floor-managers.ts -->
<script lang="ts">
  import { fm } from '../floor-managers.ts';
  let { mood = 'happy', px = 22, who }: { mood?: string; px?: number; who?: string } = $props();
</script>

{@html fm(mood, px, who)}
