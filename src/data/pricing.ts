export interface VolumeTier {
  credits: number;
  label: string;
  name: string;
  usdTotal: number;
  badge?: string;
}

export interface PricingBracket {
  minCredits: number;
  maxCredits: number | null;
  pricePerCreditMicros: number;
}

export interface SubscriptionTerm {
  id: '1m' | '3m' | '12m';
  label: string;
  shortLabel: string;
  months: number;
  discountPct: number;
}

export interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
}

export const POPULAR_CURRENCIES: CurrencyOption[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc' },
  { code: 'SAR', symbol: 'SAR', name: 'Saudi Riyal' },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real' },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso' },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand' },
];

export const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  INR: 85.0,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.4,
  AUD: 1.54,
  AED: 3.67,
  SGD: 1.34,
  JPY: 154.0,
  CHF: 0.88,
  SAR: 3.75,
  BRL: 5.8,
  MXN: 20.1,
  ZAR: 18.1,
};

export function formatConvertedMoney(
  usdAmount: number,
  currencyCode: string,
  rates: Record<string, number>,
  decimals?: number
): string {
  const code = (currencyCode || 'USD').toUpperCase();
  const rate = code === 'USD' ? 1 : (rates[code] ?? FALLBACK_USD_RATES[code] ?? 1);
  const converted = usdAmount * rate;
  const zeroDecimal = code === 'JPY' || code === 'KRW';
  const maxDigits =
    typeof decimals === 'number'
      ? decimals
      : zeroDecimal
        ? 0
        : converted >= 100
          ? 0
          : 2;

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: typeof decimals === 'number' ? decimals : maxDigits,
      maximumFractionDigits: maxDigits,
    }).format(converted);
  } catch {
    return `${code} ${converted.toFixed(maxDigits)}`;
  }
}

// Matches database/migrations/026_revised_competitive_billing_plans.sql
export const VOLUME_TIERS: VolumeTier[] = [
  { credits: 10000, label: '10K', name: 'Starter (10k)', usdTotal: 19 },
  { credits: 25000, label: '25K', name: 'Basic (25k)', usdTotal: 39 },
  { credits: 50000, label: '50K', name: 'Growth (50k)', usdTotal: 59 },
  { credits: 100000, label: '100K', name: 'Pro (100k)', usdTotal: 99, badge: 'Popular' },
  { credits: 250000, label: '250K', name: 'Business (250k)', usdTotal: 179 },
  { credits: 500000, label: '500K', name: 'Scale (500k)', usdTotal: 269 },
  { credits: 1000000, label: '1M', name: 'Agency (1M)', usdTotal: 399 },
  { credits: 2000000, label: '2M', name: 'Enterprise (2M)', usdTotal: 749, badge: 'Best Value' },
];

export const PRICING_BRACKETS: PricingBracket[] = [
  { minCredits: 1, maxCredits: 24999, pricePerCreditMicros: 1900 },
  { minCredits: 25000, maxCredits: 49999, pricePerCreditMicros: 1560 },
  { minCredits: 50000, maxCredits: 99999, pricePerCreditMicros: 1180 },
  { minCredits: 100000, maxCredits: 249999, pricePerCreditMicros: 990 },
  { minCredits: 250000, maxCredits: 499999, pricePerCreditMicros: 716 },
  { minCredits: 500000, maxCredits: 999999, pricePerCreditMicros: 538 },
  { minCredits: 1000000, maxCredits: 1999999, pricePerCreditMicros: 399 },
  { minCredits: 2000000, maxCredits: null, pricePerCreditMicros: 375 },
];

export const SUBSCRIPTION_TERMS: SubscriptionTerm[] = [
  { id: '1m', label: 'Monthly', shortLabel: '1 mo', months: 1, discountPct: 15 },
  { id: '3m', label: 'Quarterly', shortLabel: '3 mo', months: 3, discountPct: 25 },
  { id: '12m', label: 'Annual', shortLabel: '12 mo', months: 12, discountPct: 30 },
];

export const INCLUDED_FEATURES = [
  '100 free starter credits on signup (no card required)',
  'Credits never expire on Pay-As-You-Go',
  'Automatic credit refunds for Unknown results',
  'Free duplicate removal & syntax pre-check on CSVs',
  'Real-time Single, Batch JSON & Bulk CSV REST APIs',
  'HubSpot, Brevo, Mailchimp, Klaviyo, ActiveCampaign & Webhooks',
];

function resolveTierMicros(credits: number): number {
  for (const b of PRICING_BRACKETS) {
    if (credits >= b.minCredits && (b.maxCredits === null || credits <= b.maxCredits)) {
      return b.pricePerCreditMicros;
    }
  }
  return PRICING_BRACKETS[PRICING_BRACKETS.length - 1].pricePerCreditMicros;
}

export function calculateDynamicPrice(
  credits: number,
  purchaseType: 'payg' | 'subscription' = 'payg',
  termId: '1m' | '3m' | '12m' = '1m'
): {
  credits: number;
  packageName?: string;
  paygUsdTotal: number;
  usdTotal: number;
  monthlyUsdTotal: number;
  perEmail: number;
  discountPct: number;
  savingsPercent: number;
  creditsGranted: number;
} {
  const clamped = Math.max(10000, Math.min(2000000, Math.round(credits / 1000) * 1000));
  const matchedPkg = VOLUME_TIERS.find((p) => p.credits === clamped);
  const paygUsdTotal = matchedPkg
    ? matchedPkg.usdTotal
    : Math.max(1, Math.round((clamped * resolveTierMicros(clamped)) / 1_000_000));

  const baseRate = 19 / 10000;

  if (purchaseType === 'payg') {
    const perEmail = paygUsdTotal / clamped;
    const savingsPercent = Math.max(0, Math.round((1 - perEmail / baseRate) * 100));
    return {
      credits: clamped,
      packageName: matchedPkg?.name,
      paygUsdTotal,
      usdTotal: paygUsdTotal,
      monthlyUsdTotal: paygUsdTotal,
      perEmail,
      discountPct: 0,
      savingsPercent,
      creditsGranted: clamped,
    };
  }

  const term = SUBSCRIPTION_TERMS.find((t) => t.id === termId) || SUBSCRIPTION_TERMS[0];
  const monthlyUsdTotal = Math.max(
    1,
    Math.round(paygUsdTotal * ((100 - term.discountPct) / 100))
  );
  const cycleUsdTotal = monthlyUsdTotal * term.months;
  const perEmail = monthlyUsdTotal / clamped;
  const savingsPercent = Math.max(0, Math.round((1 - perEmail / baseRate) * 100));

  return {
    credits: clamped,
    packageName: matchedPkg?.name,
    paygUsdTotal,
    usdTotal: cycleUsdTotal,
    monthlyUsdTotal,
    perEmail,
    discountPct: term.discountPct,
    savingsPercent,
    creditsGranted: clamped * term.months,
  };
}

export const PRICING_FAQS = [
  {
    q: 'Do I get free credits when creating an account?',
    a: 'Yes. Every new workspace starts with 100 free starter verification credits on signup with no credit card required.',
  },
  {
    q: 'Do purchased Pay-As-You-Go credits expire?',
    a: 'No. Pay-As-You-Go credits never expire, and every tier from 10,000 to 2,000,000 credits includes all platform features.',
  },
  {
    q: 'How much do Subscriptions save compared to Pay-As-You-Go?',
    a: 'Subscriptions unlock extra discounts on top of volume pricing: 15% off on Monthly (1m), 25% off on Quarterly (3m), and 30% off on Annual (12m) billing.',
  },
  {
    q: 'Are Unknown verification results charged?',
    a: 'No. Unknown / transient results are automatically refunded back to your credit balance, and duplicate rows in CSV uploads are stripped free before dispatch.',
  },
  {
    q: 'How are catch-all domains scored?',
    a: 'Syfer never fabricates guessed scores. Unverifiable catch-all domains are transparently labeled Risky (50) unless authoritative directory evidence confirms Valid (100) or Invalid (0).',
  },
  {
    q: 'Can our workspace display billing in local currencies?',
    a: 'Yes. Inside the Syfer User Portal, workspaces support 160+ ISO 4217 currencies with live FX rate conversion and 418+ IANA timezones for usage reports.',
  },
  {
    q: 'How does the Referral Program work?',
    a: 'Workspace owners can invite up to 5 teams by email from Settings → Referrals. Bonus referral credits unlock automatically once an invited team activates a paid plan.',
  },
];
