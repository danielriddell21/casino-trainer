/* The parts of the app. Each is built on its own and knows only the shared packages. What a part lets the others use is its contract
   (contract.ts in its folder), and everyone reaches it here: parts.blackjack.render(). Nobody imports another part's files. */
export interface Parts {
  shell: typeof import('../../apps/shell/contract.ts');
  blackjack: typeof import('../../apps/blackjack/contract.ts');
  roulette: typeof import('../../apps/roulette/contract.ts');
  practice: typeof import('../../apps/practice/contract.ts');
  history: typeof import('../../apps/history/contract.ts');
  shop: typeof import('../../apps/shop/contract.ts');
}
export const parts = {} as Parts;
/* a part says it is here. The shell opens the app once they all have */
export function join<Name extends keyof Parts>(name: Name, contract: Parts[Name]) {
  parts[name] = contract;
}
