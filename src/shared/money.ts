export type MinorUnits = bigint;

export function parseMinorUnits(value: string): MinorUnits {
  const normalized = value.trim();
  if (!/^-?\d+$/.test(normalized)) {
    throw new TypeError('Minor units must be an integer string.');
  }

  return BigInt(normalized);
}

export function serializeMinorUnits(value: MinorUnits): string {
  return value.toString();
}

export function sumMinorUnits(values: readonly MinorUnits[]): MinorUnits {
  return values.reduce((total, value) => total + value, 0n);
}

export function formatMinorUnits(
  amount: MinorUnits,
  currency = 'VND',
  locale = 'vi-VN'
): string {
  const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency });
  const fractionDigits = formatter.resolvedOptions().maximumFractionDigits ?? 0;
  const scale = 10n ** BigInt(fractionDigits);
  const absoluteAmount = amount < 0n ? -amount : amount;
  const wholeAmount = absoluteAmount / scale;
  const fractionAmount = absoluteAmount % scale;
  const wholeFormatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
    useGrouping: true
  });
  const digitFormatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const localizedFraction = fractionAmount
    .toString()
    .padStart(fractionDigits, '0')
    .split('')
    .map(digit => digitFormatter.format(BigInt(digit)))
    .join('');
  const parts = formatter.formatToParts(amount < 0n ? -0 : 0);

  return parts
    .map(part => {
      if (part.type === 'integer') {
        return wholeFormatter.format(wholeAmount);
      }
      if (part.type === 'fraction') {
        return localizedFraction;
      }
      return part.value;
    })
    .join('');
}
