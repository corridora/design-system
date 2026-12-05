const decimal = new Intl.NumberFormat('en', { maximumFractionDigits: 3 });
const fractionSymbols: Record<string, string> = {
  '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾',
  '1/5': '⅕', '2/5': '⅖', '3/5': '⅗', '4/5': '⅘', '1/6': '⅙', '5/6': '⅚',
  '1/7': '⅐', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞', '1/9': '⅑', '1/10': '⅒',
};

/** Recover simple fractions from floating-point values without rounding unrelated values to them. */
export function formatFraction(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const magnitude = Math.abs(value), sign = value < 0 ? '−' : '';
  for (let denominator = 1; denominator <= 60; denominator++) {
    const numerator = Math.round(magnitude * denominator);
    if (!Number.isSafeInteger(numerator) || Math.abs(magnitude - numerator / denominator) > 1e-9) continue;
    const whole = Math.floor(numerator / denominator), remainder = numerator % denominator;
    if (!remainder) return `${whole ? sign : ''}${decimal.format(whole)}`;
    const symbol = fractionSymbols[`${remainder}/${denominator}`];
    const fraction = symbol ?? `${remainder}⁄${denominator}`;
    return `${sign}${whole ? decimal.format(whole) + (symbol ? '' : ' ') : ''}${fraction}`;
  }
  return decimal.format(value);
}
