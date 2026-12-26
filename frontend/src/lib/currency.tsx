import React, { createContext, useContext, useState } from 'react';

export interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
  rateFromUsd: number;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', rateFromUsd: 1 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rateFromUsd: 84 },
  { code: 'EUR', symbol: '€', name: 'Euro', rateFromUsd: 0.92 },
  { code: 'GBP', symbol: '£', name: 'British Pound', rateFromUsd: 0.79 },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', rateFromUsd: 3.67 },
];

interface CurrencyContextValue {
  currency: CurrencyOption;
  setCurrencyCode: (code: string) => void;
  formatMoney: (usdAmount: number) => string;
  convertAmount: (usdAmount: number) => number;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [code, setCode] = useState<string>(() => {
    return localStorage.getItem('stockflow_currency') || 'USD';
  });

  const currency = CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];

  const setCurrencyCode = (nextCode: string) => {
    setCode(nextCode);
    localStorage.setItem('stockflow_currency', nextCode);
  };

  const convertAmount = (usdAmount: number) => {
    return usdAmount * currency.rateFromUsd;
  };

  const formatMoney = (usdAmount: number) => {
    const val = convertAmount(usdAmount);
    return `${currency.symbol}${val.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrencyCode, formatMoney, convertAmount }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used inside CurrencyProvider');
  return ctx;
}
