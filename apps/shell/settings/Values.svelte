<!-- Every setting's value, in a hidden select. The list in Settings.svelte shows and changes these; settings.ts listens to them -->
<script lang="ts">
  const ALL = {
    r_dk: ['8', '6'],
    r_pk: ['0', '1'],
    r_17: ['0', '1'],
    r_db: ['any', '911', '1011'],
    r_das: ['1', '0'],
    r_cs: ['1', '0'],
    zr: ['1', '0'],
    s_c2: ['#7b4bb3', '#e0a019', '#e2701e', '#1f9aa0', '#2f8a3c', '#8a8f98'],
    s_nb: ['0', '1', '2', '3', '4'],
    s_lvl: ['coach', 'score', 'clean'],
    s_det: ['short', 'why', 'maths'],
    s_exp: ['all', 'mistakes', 'off'],
    s_tiph: ['10', '5', '2', 'off'],
    s_ride: ['ride', 'clear', 'auto'],
    s_text: ['normal', 'large'],
    s_anim: ['on', 'fast', 'off'],
    s_hap: ['on', 'off'],
    s_swp: ['on', 'off'],
    s_snd: ['on', 'off'],
    s_xdrop: ['off', 'on'],
    s_xrev: ['off', 'on'],
    s_mus: ['off', 'on'],
    s_xmas: ['off', 'on'],
    s_xshk: ['off', 'on'],
    s_xcol: ['off', 'on'],
  };
</script>

<div id="oldset" hidden>
  {#each Object.entries(ALL) as [id, of]}<select {id} aria-label={id}>{#each of as v}<option value={v}>{v}</option>{/each}</select>{/each}
</div>
