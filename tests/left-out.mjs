// What coverage.mjs lets the tests miss, and why. Each entry is a file, where the code starts, where it ends, and the reason.
// Anything here must be impossible to run in a test browser. New code belongs in a test instead.

export const LEFT_OUT = [
  // Not possible in a test browser
  ['src/shell/settings.ts', "if('serviceWorker' in navigator&&/github", "catch(function(){})})}", 'only runs on the live address'],
  ['src/shared/core.ts', '}catch(e){return Math.floor(Math.random()*n)}', '}', 'every phone we support has crypto'],
  ['src/shared/core.ts', 'else setTimeout(function(){f.remove()},1200)', 'else setTimeout(function(){f.remove()},1200)', 'for browsers that cannot animate, which are too old to run the app'],
  ['src/blackjack/blackjack.ts', 'if(!bsx)continue;', 'continue;', 'a safety net: bhPrune has already taken off bets behind a player who left'],
  ['src/blackjack/blackjack.ts', ":x.res?x.res[0]+' +£'", "'Lost £'+x.am", 'only if the bet circle is missing from the table'],
  ['src/career/progress.ts', "sn=ls('ct_shu')||[]", '||[]', 'a safety net: the shop writes ct_shu when the app opens'],
  ['src/friends/friends.ts', "if(tries===5&&on", 'return}', 'loads the page again, and with it goes the note of what ran'],
];

// Code that handles money or saves: every part of it runs
export const MONEY = {
  'rules.js': 'all',
  'src/blackjack/blackjack.ts': ['saveGS', 'bjStk', 'bjUnpack', 'stkBack', 'bjClear', 'round', 'bjDealOut', 'bjPlayOut', 'finish'],
  'src/shared/core.ts': ['ls', 'lsBad', 'rnd', 'saveW', 'saveSet', 'reward'],
  'src/shell/daily.ts': ['saveDay'],
  'src/shell/events.ts': ['streakRepair'],
  'src/practice/practice.ts': ['savePath', 'saveSets'],
  'src/roulette/roulette.ts': ['placeR', 'rTotal', 'rlBook', 'rOk', 'spinR'],
  'src/shop/shop.ts': ['shBuy', 'shUndo'],
  'src/career/progress.ts': ['prize', 'save'],
  'src/friends/friends.ts': ['refund', 'pot'],
};
