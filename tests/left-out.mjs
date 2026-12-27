// What coverage.mjs lets the tests miss, and why. Each entry is a file, where the code starts, where it ends, and the reason.
// Anything here must be impossible to run in a test browser, or about to be deleted. New code belongs in a test instead.
const DEAD = 'nothing uses it; the tidy-up deletes it';
const ACES = 'the Aces side bet was taken off the table long ago; the tidy-up deletes it', INS = 'insurance is never offered; the tidy-up deletes it';

export const LEFT_OUT = [
  // To delete (docs/ideas/tidy-the-code.md)
  ['index.html', 'function whyOld(', "rarely wins by standing.';\n}", DEAD],
  ['index.html', 'function swLabel(', 'l.style.opacity=a}', DEAD],
  ['index.html', 'function yday(', 'e?e:null}', DEAD],
  ['index.html', 'function pct(x){return(Math.round(', "+'%'}", 'the second function called pct wins, so this one never runs; the tidy-up renames it'],
  ['index.html', 'function money(v)', 'toFixed(2)}', DEAD],
  ['index.html', '// ---------- visit:', '},30000);', 'the page it draws is always hidden; the tidy-up deletes both'],
  ['index.html', "if(SIDE.ga)G.log.push(", 'edge:null});', ACES],
  ['index.html', 'if(SIDE.ga){var yc2', "lost £5</span>'}}", ACES],
  ['index.html', 'if(s.ins&&s.you)', 'net-=s.ins}', INS],
  ['index.html', 'if(d.ins', "' on average)';", INS],
  ['index.html', "case'resetw':", 'break;', 'no button does this; the tidy-up deletes it'],
  ['index.html', "case'rre':", "break;case", 'no button does this; the tidy-up deletes it'],

  ['index.html', "function(e){e.textContent={coach:'Hints", '[SET.level]}', DEAD],
  ['friends.js', 'quit(){', 'leave()}}', DEAD],

  // Not possible in a test browser
  ['index.html', "if('serviceWorker' in navigator&&/github", "catch(function(){})})}", 'only runs on the live address'],
  ['index.html', 'catch(e){return Math.floor(Math.random()*n)}', '}', 'every phone we support has crypto'],
  ['index.html', 'else setTimeout(function(){f.remove()},1200)', 'else setTimeout(function(){f.remove()},1200)', 'for browsers that cannot animate, which are too old to run the app'],
  ['index.html', 'if(!bsx)continue;', 'continue;', 'a safety net: bhPrune has already taken off bets behind a player who left'],
  ['index.html', ":x.res?x.res[0]+' +£'", "'Lost £'+x.am", 'only if the bet circle is missing from the table'],
  ['career.js', "sn=ls('ct_shu')||[]", '||[]', 'a safety net: the shop writes ct_shu when the app opens'],
  ['friends.js', "if(tries===5&&on", 'return}', 'loads the page again, and with it goes the note of what ran'],
];

// Code that handles money or saves: every part of it runs
export const MONEY = {
  'rules.js': 'all',
  'index.html': ['ls', 'lsBad', 'rnd', 'saveW', 'saveGS', 'saveDay', 'savePath', 'saveSets', 'saveSet', 'reward', 'shBuy', 'shUndo', 'streakRepair', 'bjStk', 'bjUnpack', 'stkBack', 'bjClear', 'round', 'bjDealOut', 'bjPlayOut', 'finish', 'placeR', 'rTotal', 'rlBook', 'rOk', 'spinR'],
  'career.js': ['prize', 'save'],
  'friends.js': ['refund', 'pot'],
};
