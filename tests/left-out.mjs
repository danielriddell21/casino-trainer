// What coverage.mjs lets the tests miss, and why. Each entry is a file, where the code starts, where it ends, and the reason.
// Anything here must be impossible to run in a test browser. New code belongs in a test instead.

export const LEFT_OUT = [
  // Not possible in a test browser
  ['apps/shell/settings.ts', "if ('serviceWorker' in navigator && location.hostname", '.catch(() => {});\n    });\n  }', 'only runs on the live address'],
  ['packages/state/core.ts', '} else {\n      setTimeout(() => {\n        f.remove();', '}, 1200);\n    }', 'for browsers that cannot animate, which are too old to run the app'],
  ['apps/blackjack/blackjack.ts', 'if (!bsx) continue;', 'continue;', 'a safety net: bhPrune has already taken off bets behind a player who left'],
  ['apps/blackjack/blackjack.ts', ': `Lost £${x.am}`', '`Lost £${x.am}`', 'only if the bet circle is missing from the table'],
  ['apps/blackjack/blackjack.ts', ': `${x.res[0]} +£${won}`', '`${x.res[0]} +£${won}`', 'the same'],
  ['apps/career/progress.ts', "sn = ls('ct_shu') || []", '|| []', 'a safety net: the shop writes ct_shu when the app opens'],
  ['apps/shell/friends/friends.ts', 'if (tries === 5 && on', 'return;\n  }', 'loads the page again, and with it goes the note of what ran'],
  ['apps/shell/update.svelte.ts', 'export function updateNow', 'location.reload();\n}', 'the same: update.mjs taps it, and checks what comes back'],
];

// Code that handles money or saves: every part of it runs
export const MONEY = {
  'packages/rules/rules.js': 'all',
  'apps/blackjack/blackjack.ts': ['saveGS', 'bjStk', 'bjUnpack', 'stkBack', 'bjClear', 'round', 'bjDealOut', 'bjPlayOut', 'stakeAgain', 'finish'],
  'packages/state/core.ts': ['ls', 'lsBad', 'rnd', 'saveW', 'saveSet', 'reward'],
  'apps/shell/daily.ts': ['saveDay'],
  'apps/shell/settings.ts': ['pxClean', 'pxPut', 'pxSwap', 'pxLoad'],
  'apps/shell/events.ts': ['streakRepair'],
  'apps/shell/update.svelte.ts': ['betsKeep', 'betsBack'],
  'apps/practice/practice.ts': ['savePath', 'saveSets'],
  'apps/practice/after-hours.ts': ['arcadeSave', 'arcadeOwe', 'arcadePay', 'arcadeBest', 'arcadeLoad'],
  'apps/roulette/roulette.ts': ['placeR', 'rTotal', 'rlBook', 'rOk', 'spinR'],
  'apps/shop/shop.ts': ['shBuy', 'shUndo'],
  'apps/career/progress.ts': ['prize', 'save'],
  'apps/shell/friends/friends.ts': ['refund', 'pot'],
};
