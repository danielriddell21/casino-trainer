/* Chips: which one an amount is drawn as, and which make up a bet. */
export function chipCls(a: number) {
  return `c${a >= 100 ? 100 : a >= 25 ? 25 : a >= 10 ? 10 : a >= 5 ? 5 : 2}`;
}
