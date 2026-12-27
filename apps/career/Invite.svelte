<!-- A sealed letter from the next boss. The classes o1 and o2 open it -->
<script lang="ts">
  import { INI, LET, V } from './venues.ts';
  import { RULE, seal } from './art.ts';
  let { i }: { i: number } = $props();
  const text = $derived(LET[i]);
</script>

<button class="env" data-a="seal" aria-label="Break the seal">
  <span class="bk"></span><span class="pk"></span>
  <svg class="fr" viewBox="0 0 290 200" preserveAspectRatio="none" aria-hidden="true">
    <path d="M8 0H0V192Q0 200 8 200H282Q290 200 290 192V0H282L145 112Z" fill="#efe2be" />
    <path d="M0 4L122 108L6 199Q0 197 0 192ZM290 4L168 108L284 199Q290 197 290 192Z" fill="#e6d6ab" />
    <path d="M4 198L134 96Q145 88 156 96L286 198Q284 200 280 200H10Q6 200 4 198Z" fill="#f5eaca" stroke="#cdb981" />
  </svg>
  <svg class="fl" viewBox="0 0 290 200" preserveAspectRatio="none" aria-hidden="true">
    <path d="M6 0H284Q291 2 286 7L156 112Q145 120 134 112L4 7Q-1 2 6 0Z" fill="#ecddb4" stroke="#c4ae74" stroke-width="1.500" />
  </svg>
  {@html seal(i)}
</button>
<p class="cap"><b>For your eyes only</b>Tap to break the seal</p>
<div class="ltr">
  <article class="pap">
    <h2>{text[0]}<br />{text[1]}</h2>
    {@html RULE}
    <span class="dr">{text[2]}</span><strong>{V[i].n}, {V[i].c}</strong><span>{text[3]}</span>
    {@html RULE}
    <span class="sg">{INI[i]}.</span>
  </article>
  <div class="row">
    {#if i}
      <button class="btn pri" data-a="accept">{i > 3 ? 'Pack a bag' : 'Accept'}</button>
    {:else}
      <button class="btn" data-a="notnow">Not tonight</button><button class="btn pri" data-a="accept">Accept</button>
    {/if}
  </div>
</div>
