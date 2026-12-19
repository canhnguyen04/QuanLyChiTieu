import { describe, expect, it } from 'vitest';
import {
  formatMinorUnits,
  parseMinorUnits,
  serializeMinorUnits,
  sumMinorUnits
} from './money';

describe('minor-unit money helpers', () => {
  it('formats VND without floating-point conversion', () => {
    expect(formatMinorUnits(1_234_567n)).toContain('1.234.567');
    expect(formatMinorUnits(1_234_567n)).toContain('₫');
  });

  it('formats currencies with fractional minor units', () => {
    expect(formatMinorUnits(123_456n, 'USD', 'en-US')).toBe('$1,234.56');
  });

  it('preserves negative values and large integer strings', () => {
    const amount = parseMinorUnits('-900719925474099312345');

    expect(serializeMinorUnits(amount)).toBe('-900719925474099312345');
    expect(formatMinorUnits(-12_345n)).toContain('-');
  });

  it('rejects non-integer values instead of rounding them', () => {
    expect(() => parseMinorUnits('12.5')).toThrow(TypeError);
  });

  it('sums amounts exactly', () => {
    expect(sumMinorUnits([9_007_199_254_740_993n, 2n, -1n])).toBe(9_007_199_254_740_994n);
  });
});
