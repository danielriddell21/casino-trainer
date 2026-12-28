/* Chips: which one an amount is drawn as, and which make up a bet. */
export function chipCls(a: number) {
  return `c${[100, 25, 10, 5].find(chip => a >= chip) ?? 2}`;
}
