import { registerCurrencyDecimals, resetCurrencyDecimals } from '@/js/helpers/currency-decimals';
import { areAmountsHidden } from '@/js/helpers/formatters';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useFormatCurrency } from './formatters';

vi.mock('pinia', async (importOriginal) => {
  const original = await importOriginal<typeof import('pinia')>();
  return { ...original, storeToRefs: (store: Record<string, unknown>) => store };
});

vi.mock('@/stores', async () => {
  const { ref } = await import('vue');
  return { useCurrenciesStore: () => ({ baseCurrency: ref({ currency: { code: 'USD' } }) }) };
});

describe('useFormatCurrency', () => {
  beforeEach(() => {
    registerCurrencyDecimals({
      entries: [
        { code: 'BTC', decimals: 8, isCustom: true, symbol: '₿' },
        { code: 'USDT', decimals: 6, isCustom: true, symbol: null },
      ],
    });
  });

  afterEach(() => {
    resetCurrencyDecimals();
  });

  describe('exact money amounts', () => {
    it('shows the full ISO amount with cents instead of rounding or abbreviating', () => {
      const { formatWholeOrCompactAmount } = useFormatCurrency();

      expect(formatWholeOrCompactAmount({ amount: 1234.56, currencyCode: 'USD' })).toBe('$1,234.56');
      expect(formatWholeOrCompactAmount({ amount: 1183.47, currencyCode: 'USD' })).toBe('$1,183.47');
      expect(formatWholeOrCompactAmount({ amount: 75_000, currencyCode: 'USD' })).toBe('$75,000.00');
    });

    it("keeps a custom currency's decimals, so a small amount is not rounded away", () => {
      const { formatWholeOrCompactAmount } = useFormatCurrency();

      expect(formatWholeOrCompactAmount({ amount: 0.00012345, currencyCode: 'BTC' })).toBe('0.0001235 ₿');
    });

    it('keeps every wrapper exact, including the base-currency and signed ones', () => {
      const {
        formatCompactAmount,
        formatCompactBaseCurrency,
        formatCompactLargeBaseCurrency,
        formatShortBaseCurrency,
        formatSignedWholeOrCompactAmount,
      } = useFormatCurrency();

      expect(formatCompactBaseCurrency({ amount: 1183.47 })).toBe('$1,183.47');
      expect(formatShortBaseCurrency({ amount: 1183.47 })).toBe('$1,183.47');
      expect(formatCompactLargeBaseCurrency({ amount: 1183.47 })).toBe('$1,183.47');
      expect(formatCompactAmount(1183.47, 'USD')).toBe('$1,183.47');
      expect(formatSignedWholeOrCompactAmount({ amount: -1183.47, currencyCode: 'USD' })).toBe('−$1,183.47');
    });
  });

  describe('getCurrencySymbol', () => {
    it("uses a custom currency's symbol, or its code without one", () => {
      const { getCurrencySymbol } = useFormatCurrency();

      expect(getCurrencySymbol('BTC')).toBe('₿');
      expect(getCurrencySymbol('USDT')).toBe('USDT');
    });

    it('uses the Intl symbol of an ISO code', () => {
      const { getCurrencySymbol } = useFormatCurrency();

      expect(getCurrencySymbol('EUR')).toBe('€');
    });
  });

  describe('hidden amounts', () => {
    beforeEach(() => {
      areAmountsHidden.value = true;
    });
    afterEach(() => {
      areAmountsHidden.value = false;
    });

    it('masks a signed amount without its sign', () => {
      const { formatSignedWholeOrCompactAmount } = useFormatCurrency();

      expect(formatSignedWholeOrCompactAmount({ amount: -500, currencyCode: 'USD' })).toBe('••••');
    });

    it('shows a revealed base-currency amount', () => {
      const { formatBaseCurrency } = useFormatCurrency();

      expect(formatBaseCurrency(1234.5, { revealed: true })).toBe('$1,234.50');
    });
  });
});
