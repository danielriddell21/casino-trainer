// What coverage.mjs lets the tests miss, and why. Each entry is a file, where the code starts, where it ends, and the reason.
// Anything here must be impossible to run in a test browser. New code belongs in a test instead.

export const LEFT_OUT = [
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
