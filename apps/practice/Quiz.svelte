<!-- Roulette practice: a question, then its answers or a keypad -->
<script lang="ts">
  import { Buttons } from '@casino/ui';
  import TableExtras from './TableExtras.svelte';
  import Top from './Top.svelte';
  import { quiz, quizNow } from './practice.ts';
  const q = $derived((quiz.now, quizNow()));
</script>

<section id="s_rq" class="panel" hidden>
  <Top g="rl" />
  <div class="two">
    <div>
      <div class="tbl dtbl qb" id="qcard">{@html q.html}<TableExtras /></div>
    </div>
    <div>
      <div class="qo" id="qopts">
        {#if q.keypad}
          <div class="kpd">
            <div class="kpv" id="kpv">£{q.typed}</div>
            {#each [1, 2, 3, '⌫', 4, 5, 6, 0, 7, 8, 9, 'OK'] as k}<button class={k === 'OK' ? 'btn pri' : 'btn'} data-k="qkey" data-v={k}>{k}</button>{/each}
          </div>
        {:else}
          {#each q.answers as a}<button class="btn{a.look}" data-k="qa" data-v={a.t} disabled={q.locked}>{a.t}</button>{/each}
        {/if}
      </div>
      <div class="fbw" id="qfbw">
        <div class={q.look} id="qfb">{@html q.said}</div>
        <Buttons of={[{ t: 'Next question', k: 'qnx', id: 'qnx', pri: true }]} top={8} hidden={!q.done} />
      </div>
    </div>
  </div>
</section>
