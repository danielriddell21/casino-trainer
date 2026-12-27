<!-- The tour: the page dims but for one real control, a ring and a pointing hand show what to do with it, and the floor manager says why. welcome.ts places it all -->
<script lang="ts">
  import Manager from '../shared/ui/Manager.svelte';
  import { tour, tourNow } from './welcome.ts';
  const on = $derived((tour.now, tourNow()));
</script>

{#if on}
  {#key on.key}
    <div id="wdim" data-i={on.step}></div>
    {#if !on.hand}<div id="wblk"></div>{/if}
    <div id="wring"></div>
    {#if on.hand}<div id="wgho" style:--to={on.hand}></div>{/if}
    {#if on.back}<div id="wback" class={on.card ? undefined : 'up'} hidden>{on.back}</div>{/if}
    <div id="wsay" role="status">
      <div class="fmsay">
        <Manager px={76} />
        <div class="fmb">
          <b>{on.title}</b>
          <p>{on.text}</p>
          <div class="wft">
            {#if on.leaving}
              <button data-k="welquit">Leave</button><button class="go" data-k="welstay">Keep going</button>
            {:else}
              <button data-k="welskip">Skip tour</button><small>{on.step + 1} of {on.of}</small>
              {#if !on.hand}<button class="go" data-k="welgo" data-v={on.step + 1}>Next</button>{:else if on.stuck}<button class="go" data-k="welaid">Next</button>{/if}
            {/if}
          </div>
        </div>
      </div>
    </div>
  {/key}
{/if}
