<!-- The page: the header, one section for each tab of each game, and the cards, sheets and popups that open over them -->
<script lang="ts">
  import History from './history/History.svelte';
</script>

<div class="wrap">
<div class="top">
  <div class="seg" role="group" aria-label="Game"><button id="g_bj" data-k="game" data-v="bj" aria-pressed="true">♠ Blackjack</button><button id="g_rl" data-k="game" data-v="rl" aria-pressed="false">◎ Roulette</button></div>
  <button class="wal" id="wal" data-k="prof" aria-label="Your player card"><small id="walt">♠ Rookie</small><b id="walv">£200</b></button><button id="scard" data-k="scard" aria-label="Strategy card"><span class="mini"><i class="kH"></i><i class="kH"></i><i class="kS"></i><i class="kD"></i><i class="kH"></i><i class="kS"></i><i class="kS"></i><i class="kD"></i><i class="kH"></i><i class="kD"></i><i class="kS"></i><i class="kS"></i><i class="kH"></i><i class="kH"></i><i class="kD"></i></span>?</button>
  <svg id="hold" viewBox="-120 -120 240 240" aria-hidden="true"><defs><radialGradient id="holdg" cx=".44" cy=".56" r=".575"><stop stop-color="#a5343b"/><stop offset=".7" stop-color="#7f1f28"/><stop offset="1" stop-color="#571119"/></radialGradient></defs><circle r="120" fill="url(#holdg)"/><path fill="#efe6d2" d="M117.8 16.6A119 119 0 0 1 110.5 44.1L95.7 38.2A103 103 0 0 0 102.0 14.3ZM93.8 73.3A119 119 0 0 1 73.7 93.5L63.8 80.9A103 103 0 0 0 81.2 63.4ZM44.6 110.3A119 119 0 0 1 17.1 117.8L14.8 101.9A103 103 0 0 0 38.6 95.5ZM-16.6 117.8A119 119 0 0 1 -44.1 110.5L-38.2 95.7A103 103 0 0 0 -14.3 102.0ZM-73.3 93.8A119 119 0 0 1 -93.5 73.7L-80.9 63.8A103 103 0 0 0 -63.4 81.2ZM-110.3 44.6A119 119 0 0 1 -117.8 17.1L-101.9 14.8A103 103 0 0 0 -95.5 38.6Z"/><circle r="119.2" fill="none" stroke="#ffb9ad" stroke-opacity=".55" stroke-width="1.2"/><circle r="102" fill="#6d1a22" stroke="#000" stroke-opacity=".4" stroke-width="2.4"/><circle r="100" fill="none" stroke="#e2bd6a" stroke-width="1.2"/><g fill="#e2bd6a" font-family="Georgia,serif" font-size="14" text-anchor="middle"><text y="94">♠</text><text y="94" transform="rotate(45)">♥</text><text y="94" transform="rotate(-45)">♦</text></g></svg>
</div>
<section id="s_bp" class="panel">
<div class="sbar" id="gst"></div>
<div class="two">
  <div><div class="tbl" id="tbl">
    <div class="tnote" id="tnote" hidden></div><div class="zone"><div class="cards" id="dcards"></div><span class="tot" id="dtot" style="visibility:hidden">-</span></div>
    <div class="arc" id="arc"></div>
    <div class="seats" id="seats"></div>
    <div class="mine" id="mine"></div>
    <div class="skiph" id="skiph" hidden>tap to speed up</div>
    <div class="sanim" id="sanim" hidden></div>
    <div class="rtoast coach" id="rtoast" hidden></div>
    <div id="coach"></div>
  </div></div>
  <div><div class="ctl" id="ctl"></div></div>
</div>
</section>
<section id="s_bd" class="panel" hidden>
<div class="drow"></div>
<div class="phub"></div>
<div class="two">
  <div><div class="tbl dtbl">
    <div class="lab">Dealer</div><div class="cards" id="dr_d"></div>
    <div class="lab" style="margin-top:14px">You</div><div class="cards" id="dr_p"></div>
    <div style="text-align:center"><span class="tot" id="dr_t"></span></div>
  </div></div>
  <div>
    <div class="acts" style="margin-top:10px">
      <button class="btn" data-k="dr" data-v="H">Hit</button><button class="btn" data-k="dr" data-v="S">Stand</button>
      <button class="btn" data-k="dr" data-v="D">Double</button><button class="btn" data-k="dr" data-v="P">Split</button>
    </div>
    <div class="fbw" id="fbw"><div class="fb" id="fb">Pick the best play.</div>
    <button class="btn pri" id="drnx" data-k="drnx" style="width:100%;margin-top:8px" hidden>Next hand</button></div>
  </div>
</div>
</section>
<section id="s_rp" class="panel" hidden>
<div class="sbar" id="rst"></div>
<div class="two">
  <div>
    <div class="laywrap"><div class="rhead"><div class="rstrip"><b id="rres" class="rball">?</b><div class="hist" id="rhist"></div><div class="rtog"><button data-k="rview" data-v="grid" id="rv_grid" aria-label="Table layout">▦</button><button data-k="rview" data-v="track" id="rv_track" aria-label="Racetrack">◯</button></div></div><div class="coach rline tdrop" id="rmsg" data-k="rclose" hidden></div></div><div class="lay" id="lay"></div><div class="track" id="track" hidden><svg id="tsvg" viewBox="0 0 360 176"></svg><p class="note" style="margin:4px 2px 0">Tap a number for a <b>neighbours</b> bet (it plus 2 either side = 5 chips). Tap a section for a call bet. Your chip size is used per chip.</p></div></div>
    <div class="rbar"><span class="t">On table <b id="rtot">£0</b><br>£2 a number · £10 outside</span><div class="rchips"><button class="rch c2" data-k="rchip" data-v="2">£2</button><button class="rch c5" data-k="rchip" data-v="5">£5</button><button class="rch c10" data-k="rchip" data-v="10">£10</button><button class="rch c25" data-k="rchip" data-v="25">£25</button><button class="rch c100" data-k="rchip" data-v="100">£100</button></div></div>
    <div class="row3" style="grid-template-columns:1fr 1fr 1.6fr"><button class="btn" data-k="rundo">Undo</button><button class="btn" data-k="rclr">Clear</button><button class="btn pri" id="rspin" data-k="rspin" style="font-size:16px">Spin</button></div>
  </div>
</div>
</section>
<div class="sheet" id="seatpop" hidden><div class="sh spc" style="padding-bottom:20px"></div></div>
<div class="wov" id="wov" hidden><div class="wb" id="wheelbox"><div class="ptr"></div><div class="wclip"><svg id="wheel" viewBox="-150 -150 300 300"></svg></div><svg id="bsvg" viewBox="-150 -150 300 300" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1"><defs><radialGradient id="bgr" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#ececec"/><stop offset="1" stop-color="#8f8f8f"/></radialGradient></defs><circle id="ball" cx="0" cy="-141" r="6.5" fill="url(#bgr)" stroke="rgba(0,0,0,.4)" stroke-width=".7"/></svg><div class="hub"><b id="rhub"></b></div></div><div class="note" id="wskip" style="text-align:center;color:#fff">Tap to skip</div></div>
<section id="s_rq" class="panel" hidden>
<div class="drow"></div>
<div class="phub"></div>
<div class="two">
  <div><div class="tbl dtbl qb" id="qcard"></div></div>
  <div><div class="qo" id="qopts"></div><div class="fbw" id="qfbw"><div class="fb" id="qfb">Pick an answer.</div><button class="btn pri" data-k="qnx" id="qnx" style="width:100%;margin-top:8px" hidden>Next question</button></div></div>
</div>
</section>
</div>
<nav class="nav" role="tablist"><div><button id="v_play" role="tab" data-k="view" data-v="play"><i></i>Play</button><button id="v_prac" role="tab" data-k="view" data-v="prac"><i></i>Practice</button><button id="v_hist" role="tab" data-k="view" data-v="hist"><i></i>History</button><span id="cbar" aria-hidden="true"><span id="cchip"></span><b>Play</b><b>Practice</b><b>History</b></span></div></nav>
<div id="cdim"></div><div id="hang">
<div id="csheet" class="hcard" role="dialog" aria-label="Strategy card"><div id="csbody"></div>
<div id="csch" class="cspg"><div class="pls" id="chsec"><button data-k="chsec" data-v="H">Hard</button><button data-k="chsec" data-v="S">Soft</button><button data-k="chsec" data-v="P">Pairs</button></div>
  <table class="ch" id="chart"></table>
</div>
<div id="cskey"><div><span><i class="aH">H</i>Hit</span><span><i class="aS">S</i>Stand</span><span><i class="aP">Sp</i>Split</span><span><i class="aD">D</i>Double</span></div><div><span><i class="aDs">Ds</i>Double or stand</span><span><i class="kw">2</i>Weak spot</span><span><i class="km"></i>Mastered</span></div></div>
<div id="cspay" class="cspg" hidden><div class="pls" id="rcsec"><button data-k="rcsec" data-v="pay">Payouts</button><button data-k="rcsec" data-v="plan">Bet plan</button></div>
  <table id="rpay"><tbody><tr><th>Bet</th><th>Pays</th><th>Numbers of 37</th></tr></tbody></table>
  <div class="csr lk" id="rplan" hidden></div>
</div>
<div id="csmode"></div><div class="cpull"></div></div>
<div id="psheet" class="hcard" role="dialog" aria-label="Player card"><div id="cbhead"><b>Settings</b><button data-k="setback">Flip back</button></div><div id="cbtabs"></div><div id="pfront"></div><div id="profbody"></div><div id="cbsig"><i id="cbname"></i><span id="cbver"></span></div><div class="cpull"></div></div></div>
<div class="cmod" id="xmod" hidden><div><div class="xb"></div></div></div>
<div id="shop" role="dialog" aria-modal="true" aria-label="Shop" hidden><div id="shhd"><b>Shop</b><span id="shpot"></span><button id="shx" data-k="shopx" aria-label="Close shop">✕</button></div><div id="shwin"><div id="shstg"></div><span id="shsale"></span></div><div id="shinf"></div><div id="shtab"></div><div id="shbody"></div></div>
<History />
<div id="oldset" hidden><div>
  <h3>Blackjack table rules</h3>
  <div class="sg">
    <div><label for="r_dk">Decks</label><select id="r_dk"><option value="8">8 decks</option><option value="6">6 decks</option></select></div>
    <div><label for="r_pk">Dealer 2nd card</label><select id="r_pk"><option value="0">After players (no peek)</option><option value="1">Peeks at start</option></select></div>
    <div><label for="r_17">Soft 17</label><select id="r_17"><option value="0">Dealer stands</option><option value="1">Dealer hits</option></select></div>
    <div><label for="r_db">Double on</label><select id="r_db"><option value="any">Any 2 cards</option><option value="911">9, 10, 11 only</option><option value="1011">10, 11 only</option></select></div>
    <div><label for="r_das">Double after split</label><select id="r_das"><option value="1">Yes (not on aces)</option><option value="0">Not allowed</option></select></div>
    <div><label for="r_cs">Shuffling</label><select id="r_cs"><option value="1">Continuous shuffler</option><option value="0">Shoe with cut card</option></select></div>
  </div>
  <p class="note" id="edge"></p>
  <p class="note">Set up for a casino table: 8 decks, no peek, stands on soft 17, double any 2 cards, double after split (not aces), split aces get one card and can't be re-split, 3:2. If the table is Free Bet Blackjack, this strategy doesn't apply.</p>
  <h3>Roulette</h3>
  <label class="note" for="zr" style="display:block;margin:0 0 4px">If zero lands on red/black, odd/even or high/low</label>
  <select id="zr"><option value="1">Half back</option><option value="0">Lose all</option></select>
  <label class="note" for="s_c2" style="display:block;margin:8px 0 4px">Your £2 colour chip (it varies by table)</label><select id="s_c2"><option value="#7b4bb3">Purple</option><option value="#e0a019">Yellow</option><option value="#e2701e">Orange</option><option value="#1f9aa0">Teal</option><option value="#2f8a3c">Green</option><option value="#8a8f98">Grey</option></select>
  <h3>Other players</h3>
  <div class="sg">
    <div><label for="s_nb">How many</label><select id="s_nb"><option value="0">None</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select></div>
  </div>
  <p class="note">Pro plays perfectly. Casual makes a mistake about 1 in 5 moves. Hunch player never risks busting on 12+ and splits 10s.</p>
  <h3>Coach</h3>
  <div class="sg">
    <div><label for="s_lvl">Play mode (both games)</label><select id="s_lvl"><option value="coach">Coach: hints and warnings</option><option value="score">Score: graded after</option><option value="clean">Clean: just play</option></select></div>
    <div><label for="s_det">Hint detail</label><select id="s_det"><option value="short">Short: one line</option><option value="why">Explained: the reason why</option><option value="maths">With the maths</option></select></div>
    <div><label for="s_exp">Other blackjack players</label><select id="s_exp"><option value="all">Pause and explain every move</option><option value="mistakes">Pause on mistakes only</option><option value="off">Don't pause</option></select></div>
    <div><label for="s_tiph">Tips hide after</label><select id="s_tiph"><option value="10">10 seconds</option><option value="5">5 seconds</option><option value="2">2 seconds</option><option value="off">Never</option></select></div>
    <div><label for="s_ride">After a hand or spin</label><select id="s_ride"><option value="ride">Let it ride</option><option value="clear">Clear</option><option value="auto">Auto rebet</option></select></div>
  </div>
  <h3>Animations</h3>
  <select id="s_anim"><option value="on">On</option><option value="fast">Fast</option><option value="off">Off</option></select>
  <p class="note">Tap the table or the wheel any time to skip ahead.</p>
  <h3>Haptics</h3>
  <select id="s_hap"><option value="on">On</option><option value="off">Off</option></select>
  <p class="note">Little vibrations on taps, wins and losses. Works on most Android phones and on iPhone with iOS 18+ (taps only). Turn off Silent mode/Reduce Motion if you feel nothing.</p>
  <select id="s_swp"><option value="on">On</option><option value="off">Off</option></select>
  <h3>Sounds</h3>
  <select id="s_snd" aria-label="Sounds"><option value="on">On</option><option value="fallback">If no haptics</option><option value="off">Off</option></select>
  <p class="note">Chip clacks, the ball rolling, bouncing and landing, wins and losses. Needs your ringer on.</p>
  <h3>Experimental: tap moments</h3>
  <p class="note" style="margin-top:0">iPhone only buzzes when you tap, so these put a tap at the big moments: tap the wheel to drop the ball, tap for the dealer's last card, tap coins on the practice table to collect winnings.</p>
  <div class="sg" style="grid-template-columns:repeat(3,minmax(0,1fr))">
    <div><label for="s_xdrop">Drop the ball</label><select id="s_xdrop"><option value="off">Off</option><option value="on">On</option></select></div>
    <div><label for="s_xrev">Dealer's card</label><select id="s_xrev"><option value="off">Off</option><option value="on">On</option></select></div>
    <div><label for="s_mus">Music</label><select id="s_mus"><option value="off">Off</option><option value="on">On</option></select></div><div><label for="s_xmas">Seasonal effects</label><select id="s_xmas"><option value="off">Off</option><option value="on">On</option></select></div><div><label for="s_xshk">Shake gestures</label><select id="s_xshk"><option value="off">Off</option><option value="on">On</option></select></div><div><label for="s_xcol">Practice coins</label><select id="s_xcol"><option value="off">Off</option><option value="on">On</option></select></div>
  </div>
</div></div>
