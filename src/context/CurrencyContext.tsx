import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

export type SupportedCurrency = 'USD' | 'LKR' | 'EUR' | 'GBP' | 'AUD';

export const CURRENCY_META: Record<
  SupportedCurrency,
  { code: SupportedCurrency; label: string; symbol: string; decimals: number }
> = {
  USD: { code: 'USD', label: 'US Dollar', symbol: '$', decimals: 0 },
  LKR: { code: 'LKR', label: 'Sri Lankan Rupee', symbol: 'LKR ', decimals: 0 },
  EUR: { code: 'EUR', label: 'Euro', symbol: '€', decimals: 0 },
  GBP: { code: 'GBP', label: 'British Pound', symbol: '£', decimals: 0 },
  AUD: { code: 'AUD', label: 'Australian Dollar', symbol: 'A$', decimals: 0 },
};

interface CurrencyContextValue {
  currency: SupportedCurrency;
  setCurrency: (next: SupportedCurrency) => void;
  rates: Record<string, number>;
  rateSource: 'live' | 'cached' | 'fallback';
  updatedAt: string | null;
  markupPercent: number;
  setMarkupPercent: (pct: number) => void;
  loadingRates: boolean;
  refreshRates: () => Promise<void>;
  convertFromUsd: (amountUsd: number, target?: SupportedCurrency) => number;
  formatMoney: (amountUsd: number, target?: SupportedCurrency) => string;
}

const DEFAULT_RATES: Record<string, number> = {
  USD: 1,
  LKR: 298.5,
  EUR: 0.92,
  GBP: 0.79,
  AUD: 1.54,
};

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: 'USD',
  setCurrency: () => {},
  rates: DEFAULT_RATES,
  rateSource: 'fallback',
  updatedAt: null,
  markupPercent: 0,
  setMarkupPercent: () => {},
  loadingRates: false,
  refreshRates: async () => {},
  convertFromUsd: (n) => n,
  formatMoney: (n) => `$${Math.round(n).toLocaleString('en-US')}`,
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<SupportedCurrency>('USD');
  const [rates, setRates] = useState<Record<string, number>>(DEFAULT_RATES);
  const [rateSource, setRateSource] = useState<'live' | 'cached' | 'fallback'>(
    'fallback',
  );
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [markupPercent, setMarkupPercent] = useState<number>(0);
  const [loadingRates, setLoadingRates] = useState<boolean>(false);

  const refreshRates = useCallback(async () => {
    setLoadingRates(true);
    try {
      const res = await fetch('/api/exchange-rates');
      if (!res.ok) return;
      const data = (await res.json()) as {
        rates?: Record<string, number>;
        source?: 'live' | 'cached' | 'fallback';
        updatedAt?: string;
      };
      if (data.rates) {
        setRates({ ...DEFAULT_RATES, ...data.rates });
      }
      if (data.source) setRateSource(data.source);
      if (data.updatedAt) setUpdatedAt(data.updatedAt);
    } catch {
      // Keep fallback rates if server FX route is temporarily unreachable
    } finally {
      setLoadingRates(false);
    }
  }, []);

  useEffect(() => {
    void refreshRates();
  }, [refreshRates]);

  const convertFromUsd = useCallback(
    (amountUsd: number, target: SupportedCurrency = currency) => {
      if (target === 'USD') return Math.round(amountUsd);
      const baseRate = rates[target] ?? DEFAULT_RATES[target] ?? 1;
      const adjustedRate = baseRate * (1 + markupPercent / 100);
      return Math.round(amountUsd * adjustedRate);
    },
    [currency, markupPercent, rates],
  );

  const formatMoney = useCallback(
    (amountUsd: number, target: SupportedCurrency = currency) => {
      const meta = CURRENCY_META[target];
      const converted = convertFromUsd(amountUsd, target);
      return `${meta.symbol}${converted.toLocaleString('en-US')}`;
    },
    [convertFromUsd, currency],
  );

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        rates,
        rateSource,
        updatedAt,
        markupPercent,
        setMarkupPercent,
        loadingRates,
        refreshRates,
        convertFromUsd,
        formatMoney,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  return useContext(CurrencyContext);
}
