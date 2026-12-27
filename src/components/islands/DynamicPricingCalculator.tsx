import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Coins, Search } from 'lucide-react';
import {
  VOLUME_TIERS,
  SUBSCRIPTION_TERMS,
  INCLUDED_FEATURES,
  POPULAR_CURRENCIES,
  FALLBACK_USD_RATES,
  calculateDynamicPrice,
  formatConvertedMoney,
  type CurrencyOption,
} from '@/data/pricing';
import { TRANSLATIONS, type LangCode } from '@/data/i18n';

const SLIDER_MIN = 10000;
const SLIDER_MAX = 2000000;
const FX_CACHE_KEY = 'syfer-fx-usd-v1';
const CURRENCY_STORAGE_KEY = 'syfer-currency';

interface DynamicPricingCalculatorProps {
  registerUrl: string;
  showSchedule?: boolean;
}

function buildCurrencyList(rates: Record<string, number>): CurrencyOption[] {
  const popularCodes = new Set(POPULAR_CURRENCIES.map((c) => c.code));
  const extraCodes = Object.keys(rates).filter((code) => !popularCodes.has(code));
  let displayNames: Intl.DisplayNames | null = null;
  try {
    displayNames = new Intl.DisplayNames(['en'], { type: 'currency' });
  } catch {
    displayNames = null;
  }

  const extras: CurrencyOption[] = extraCodes.sort().map((code) => {
    let symbol = code;
    try {
      const parts = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: code,
        currencyDisplay: 'narrowSymbol',
      }).formatToParts(0);
      symbol = parts.find((p) => p.type === 'currency')?.value || code;
    } catch {
      symbol = code;
    }
    return {
      code,
      symbol,
      name: displayNames?.of(code) || code,
    };
  });

  return [...POPULAR_CURRENCIES, ...extras];
}

export default function DynamicPricingCalculator({
  registerUrl,
  showSchedule = false,
}: DynamicPricingCalculatorProps) {
  const [credits, setCredits] = useState<number>(100000);
  const [purchaseType, setPurchaseType] = useState<'payg' | 'subscription'>('payg');
  const [termId, setTermId] = useState<'1m' | '3m' | '12m'>('1m');
  const [currency, setCurrency] = useState<string>('USD');
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_USD_RATES);
  const [isLiveFx, setIsLiveFx] = useState<boolean>(false);
  const [lang, setLang] = useState<LangCode>('en');
  const [currencyOpen, setCurrencyOpen] = useState<boolean>(false);
  const [currencyQuery, setCurrencyQuery] = useState<string>('');
  const currencyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCurrencyOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    const storedLang = localStorage.getItem('syfer-lang') as LangCode | null;
    if (storedLang && TRANSLATIONS[storedLang]) setLang(storedLang);
    const storedCur = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (storedCur) setCurrency(storedCur.toUpperCase());

    const onLang = (e: Event) => {
      const next = (e as CustomEvent<LangCode>).detail;
      if (next && TRANSLATIONS[next]) setLang(next);
    };
    const onCurrency = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      if (next) setCurrency(next.toUpperCase());
    };

    window.addEventListener('syfer:lang', onLang);
    window.addEventListener('syfer:currency', onCurrency);

    try {
      const cached = sessionStorage.getItem(FX_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as { ts: number; rates: Record<string, number> };
        if (parsed.rates && Date.now() - parsed.ts < 6 * 3600 * 1000) {
          setRates({ ...FALLBACK_USD_RATES, ...parsed.rates });
          setIsLiveFx(true);
          return () => {
            window.removeEventListener('syfer:lang', onLang);
            window.removeEventListener('syfer:currency', onCurrency);
          };
        }
      }
    } catch {
      // ignore storage errors
    }

    fetch('https://open.er-api.com/v6/latest/USD')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.result === 'success' && data.rates) {
          setRates({ ...FALLBACK_USD_RATES, ...data.rates });
          setIsLiveFx(true);
          try {
            sessionStorage.setItem(
              FX_CACHE_KEY,
              JSON.stringify({ ts: Date.now(), rates: data.rates })
            );
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        // Keep fallback rates silently
      });

    return () => {
      window.removeEventListener('syfer:lang', onLang);
      window.removeEventListener('syfer:currency', onCurrency);
    };
  }, []);

  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const quote = calculateDynamicPrice(credits, purchaseType, termId);
  const currencyList = useMemo(
    () => (currencyOpen ? buildCurrencyList(rates) : POPULAR_CURRENCIES),
    [currencyOpen, rates]
  );

  const selectedCurrencyOption = useMemo(
    () =>
      currencyList.find((c) => c.code === currency) ||
      POPULAR_CURRENCIES.find((c) => c.code === currency) || {
        code: currency,
        symbol: currency,
        name: currency,
      },
    [currencyList, currency]
  );

  // Strictly cap visible data rows to 3 (+ 1 search bar row = 4 rows total)
  const visibleCurrencies = useMemo(() => {
    const q = currencyQuery.trim().toLowerCase();
    if (!q) {
      const rest = currencyList.filter((c) => c.code !== currency);
      return [selectedCurrencyOption, ...rest].slice(0, 3);
    }
    return currencyList
      .filter(
        (c) =>
          c.code.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.symbol.toLowerCase().includes(q)
      )
      .slice(0, 3);
  }, [currencyQuery, currencyList, currency, selectedCurrencyOption]);

  const handleCurrencyChange = (nextCode: string) => {
    const upper = nextCode.toUpperCase();
    setCurrency(upper);
    setCurrencyOpen(false);
    setCurrencyQuery('');
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, upper);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent('syfer:currency', { detail: upper }));
  };

  const handleInputChange = (val: string) => {
    const numeric = Number(val.replace(/[^0-9]/g, ''));
    if (!Number.isNaN(numeric)) {
      setCredits(Math.max(0, Math.min(SLIDER_MAX, numeric)));
    }
  };

  const handleBlur = () => {
    if (credits < SLIDER_MIN) setCredits(SLIDER_MIN);
  };

  const perEmailFormatted = formatConvertedMoney(
    quote.perEmail,
    currency,
    rates,
    currency === 'JPY' || currency === 'KRW' ? 2 : 5
  );

  return (
    <div className="space-y-8">
      <div className="corp-card rounded-2xl">
        <div className="grid lg:grid-cols-12">
          {/* Left: Interactive Volume & Billing Mode Selector */}
          <div className="p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-400">
                {dict['est.eyebrow']}
              </span>

              {/* Compact 4-Row Currency Selector (1 search bar + 3 currency rows) */}
              <div className="relative flex items-center gap-2" ref={currencyRef}>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Coins className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                  <span>{dict['price.currency'] || 'Currency'}:</span>
                </span>

                <button
                  type="button"
                  id="pricing-currency-select"
                  aria-expanded={currencyOpen}
                  aria-haspopup="listbox"
                  onClick={() => setCurrencyOpen((prev) => !prev)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15 dark:border-slate-700 dark:bg-[#07111f] dark:text-slate-100 dark:hover:bg-[#10233d]"
                >
                  <span className="font-mono">{selectedCurrencyOption.code}</span>
                  <span className="text-slate-400">({selectedCurrencyOption.symbol})</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {currencyOpen && (
                  <div className="absolute right-0 top-10 z-50 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-[#0d1b2e]">
                    {/* Row 1: Search bar */}
                    <div className="relative mb-1">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        autoFocus
                        value={currencyQuery}
                        onChange={(e) => setCurrencyQuery(e.target.value)}
                        placeholder="Search currency (USD, INR, EUR)..."
                        aria-label="Search currency"
                        className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-brand-600 focus:bg-white dark:border-slate-700 dark:bg-[#07111f] dark:text-white dark:placeholder-slate-500"
                      />
                    </div>

                    {/* Rows 2-4: Strictly max 3 currency rows */}
                    <div role="listbox" className="space-y-0.5">
                      {visibleCurrencies.length === 0 ? (
                        <div className="px-3 py-2 text-center text-xs text-slate-500 dark:text-slate-400">
                          No matching currency
                        </div>
                      ) : (
                        visibleCurrencies.map((c) => {
                          const active = c.code === currency;
                          return (
                            <button
                              key={c.code}
                              type="button"
                              role="option"
                              aria-selected={active}
                              onClick={() => handleCurrencyChange(c.code)}
                              className={`flex h-8 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-xs transition ${
                                active
                                  ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-900/50 dark:text-brand-300'
                                  : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-[#13253e]'
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-1.5 truncate">
                                <span className="font-mono font-bold">{c.code}</span>
                                <span className="truncate text-slate-500 dark:text-slate-400">
                                  {c.name}
                                </span>
                              </span>
                              <span className="flex shrink-0 items-center gap-1 font-mono text-[11px]">
                                <span>{c.symbol}</span>
                                {active && <Check className="h-3 w-3 text-brand-600 dark:text-brand-400" />}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">
                {dict['est.title']}
              </h3>

              {/* Pay-As-You-Go vs Subscription Toggle */}
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs dark:border-slate-700 dark:bg-[#07111f]">
                <button
                  type="button"
                  onClick={() => setPurchaseType('payg')}
                  className={`rounded-md px-3 py-1 font-semibold transition ${
                    purchaseType === 'payg'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-[#13253e] dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Pay-As-You-Go
                </button>
                <button
                  type="button"
                  onClick={() => setPurchaseType('subscription')}
                  className={`rounded-md px-3 py-1 font-semibold transition ${
                    purchaseType === 'subscription'
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Subscription (Save up to 30%)
                </button>
              </div>
            </div>

            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              {dict['est.sub']}
            </p>

            {/* Subscription Term Selector */}
            {purchaseType === 'subscription' && (
              <div className="mt-4 grid grid-cols-3 gap-2">
                {SUBSCRIPTION_TERMS.map((t) => {
                  const active = termId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTermId(t.id)}
                      className={`rounded-lg border px-3 py-2 text-left transition ${
                        active
                          ? 'border-brand-600 bg-brand-50 text-brand-800 dark:border-brand-400 dark:bg-brand-950/60 dark:text-brand-200'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-[#07111f] dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{t.label}</span>
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          -{t.discountPct}%
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        Billed every {t.shortLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Direct Email Input + Slider */}
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#07111f]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <label
                  htmlFor="pricing-volume-input"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                >
                  {dict['price.howMany'] || 'How many emails do you need to verify?'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="pricing-volume-input"
                    type="text"
                    inputMode="numeric"
                    value={credits.toLocaleString()}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onBlur={handleBlur}
                    className="w-36 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-right font-mono text-sm font-semibold text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 dark:border-slate-700 dark:bg-[#0d1b2e] dark:text-white"
                  />
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">credits</span>
                </div>
              </div>

              <div className="mt-4">
                <input
                  type="range"
                  aria-label="Email verification credit volume"
                  min={SLIDER_MIN}
                  max={SLIDER_MAX}
                  step={1000}
                  value={Math.min(SLIDER_MAX, Math.max(SLIDER_MIN, credits))}
                  onChange={(e) => setCredits(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-brand-600 dark:bg-slate-700 dark:accent-brand-400"
                />
                <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-400">
                  <span>10,000</span>
                  <span>500,000</span>
                  <span>1,000,000</span>
                  <span>2,000,000</span>
                </div>
              </div>
            </div>

            {/* Quick Volume Tiers */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium">{dict['price.quickTiers'] || 'Pay-as-you-go volume tiers:'}</span>
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {dict['price.neverExpire'] || 'Credits never expire'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {VOLUME_TIERS.map((tier) => {
                  const active = quote.credits === tier.credits;
                  const displayUsd =
                    purchaseType === 'subscription'
                      ? Math.max(1, Math.round(tier.usdTotal * ((100 - quote.discountPct) / 100)))
                      : tier.usdTotal;
                  return (
                    <button
                      key={tier.credits}
                      type="button"
                      onClick={() => setCredits(tier.credits)}
                      className={`rounded-lg border px-2 py-2 text-center transition ${
                        active
                          ? 'border-brand-600 bg-brand-600 text-white shadow-sm dark:border-brand-400 dark:bg-brand-500'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 dark:border-slate-700 dark:bg-[#07111f] dark:text-slate-200 dark:hover:border-brand-600'
                      }`}
                    >
                      <div className="font-mono text-xs font-bold">{tier.label}</div>
                      <div
                        className={`truncate text-[10px] ${
                          active ? 'text-brand-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {formatConvertedMoney(displayUsd, currency, rates)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Included Features */}
            <ul className="mt-6 grid gap-2 border-t border-slate-100 pt-5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300 sm:grid-cols-2">
              {INCLUDED_FEATURES.map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right: Dynamic Quote Summary */}
          <div className="flex flex-col justify-between rounded-b-2xl border-t border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#081526] sm:p-8 lg:col-span-5 lg:rounded-r-2xl lg:rounded-bl-none lg:border-l lg:border-t-0">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {purchaseType === 'subscription'
                    ? `${SUBSCRIPTION_TERMS.find((t) => t.id === termId)?.label} Subscription`
                    : dict['price.paygSummary'] || 'Pay-As-You-Go Estimate'}
                </span>
                {quote.discountPct > 0 ? (
                  <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    -{quote.discountPct}% Sub Discount
                  </span>
                ) : (
                  quote.savingsPercent > 0 && (
                    <span className="rounded-md bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-900/50 dark:text-brand-300">
                      Save {quote.savingsPercent}%
                    </span>
                  )
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-baseline gap-2">
                <span className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                  {formatConvertedMoney(quote.monthlyUsdTotal, currency, rates)}
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {currency} {purchaseType === 'subscription' ? '/ month' : 'one-time'}
                </span>
              </div>

              {purchaseType === 'subscription' && termId !== '1m' && (
                <div className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                  Billed {formatConvertedMoney(quote.usdTotal, currency, rates)} per{' '}
                  {termId === '3m' ? 'quarter' : 'year'} ({quote.creditsGranted.toLocaleString()} credits/cycle)
                </div>
              )}

              {currency !== 'USD' && (
                <div className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Base: ${quote.monthlyUsdTotal.toLocaleString()} USD ({isLiveFx ? 'live FX rate' : 'approx. FX rate'})
                </div>
              )}

              <div className="mt-2 font-mono text-sm font-semibold text-brand-700 dark:text-brand-400">
                {quote.packageName ? `${quote.packageName} • ` : ''}
                {quote.credits.toLocaleString()} credits{purchaseType === 'subscription' ? '/mo' : ''}
              </div>

              <dl className="mt-6 space-y-3 border-t border-slate-200 pt-5 text-xs dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Rate per verification</dt>
                  <dd className="font-mono font-semibold text-slate-900 dark:text-white">
                    {perEmailFormatted}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Free starter credits</dt>
                  <dd className="font-semibold text-emerald-700 dark:text-emerald-400">100 free on signup</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Unknown results &amp; duplicates</dt>
                  <dd className="font-semibold text-emerald-700 dark:text-emerald-400">Refunded / Free</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Portal billing currencies</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">160+ ISO 4217</dd>
                </div>
              </dl>
            </div>

            <div className="mt-8 space-y-2.5">
              <a
                href={registerUrl}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400"
              >
                {dict['price.buyCredits'] || 'Get started with'}{' '}
                {quote.credits.toLocaleString()} credits
                <ArrowRight className="h-4 w-4" />
              </a>
              <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                Need 2M+ volume? Contact sales inside the portal for custom enterprise pricing.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Currency-Synced Volume Rate Schedule (shown on /pricing) */}
      {showSchedule && (
        <div className="corp-card overflow-hidden rounded-2xl">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-[#0b182a] sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Competitive Volume Rate Schedule ({currency})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pay-As-You-Go credits never expire. Subscriptions save 15% (1m), 25% (3m), or 30% (12m).
              </p>
            </div>
            <a
              href="/help/billing-referrals"
              className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-400"
            >
              Read billing &amp; referral docs →
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-white text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-[#0d1b2e] dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3">Package</th>
                  <th className="px-6 py-3">PAYG ({currency})</th>
                  <th className="px-6 py-3">Annual -30% ({currency}/mo)</th>
                  <th className="px-6 py-3">Cost per Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-[#0d1b2e]">
                {VOLUME_TIERS.map((tier) => {
                  const annualMonthlyUsd = Math.max(1, Math.round(tier.usdTotal * 0.7));
                  const perUnit = formatConvertedMoney(
                    tier.usdTotal / tier.credits,
                    currency,
                    rates,
                    currency === 'JPY' || currency === 'KRW' ? 2 : 5
                  );
                  return (
                    <tr
                      key={tier.credits}
                      onClick={() => setCredits(tier.credits)}
                      className="cursor-pointer transition hover:bg-slate-50/80 dark:hover:bg-[#12233b]"
                    >
                      <td className="px-6 py-3.5 text-xs font-semibold text-slate-900 dark:text-white">
                        <span>{tier.name}</span>
                        {tier.badge && (
                          <span className="ml-2 rounded bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700 dark:bg-brand-900/50 dark:text-brand-300">
                            {tier.badge}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold text-brand-700 dark:text-brand-300">
                        {formatConvertedMoney(tier.usdTotal, currency, rates)}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatConvertedMoney(annualMonthlyUsd, currency, rates)}/mo
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {perUnit}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
