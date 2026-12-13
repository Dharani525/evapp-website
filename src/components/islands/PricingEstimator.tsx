import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { TRANSLATIONS, type LangCode } from '@/data/i18n';

interface Plan {
  id: string;
  name: string;
  usdPrice: number;
  credits: number;
  creditsLabel: string;
}

const PLANS: Plan[] = [
  { id: 'starter', name: 'Starter', usdPrice: 29, credits: 5000, creditsLabel: '5,000 Credits' },
  { id: 'pro', name: 'Pro', usdPrice: 99, credits: 25000, creditsLabel: '25,000 Credits' },
  { id: 'enterprise', name: 'Enterprise', usdPrice: 299, credits: 100000, creditsLabel: '100,000 Credits' },
];

const VOLUMES = [2500, 5000, 15000, 25000, 50000, 100000];

export default function PricingEstimator({ registerUrl }: { registerUrl: string }) {
  const [emails, setEmails] = useState<number>(25000);
  const [lang, setLang] = useState<LangCode>('en');

  useEffect(() => {
    const stored = localStorage.getItem('syfer-lang') as LangCode | null;
    if (stored && TRANSLATIONS[stored]) setLang(stored);
    const onLang = (e: Event) => {
      const next = (e as CustomEvent<LangCode>).detail;
      if (next && TRANSLATIONS[next]) setLang(next);
    };
    window.addEventListener('syfer:lang', onLang);
    return () => window.removeEventListener('syfer:lang', onLang);
  }, []);

  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const recommended =
    emails <= 5000 ? PLANS[0] : emails <= 25000 ? PLANS[1] : PLANS[2];
  const perEmail = (recommended.usdPrice / recommended.credits).toFixed(5);

  return (
    <div className="corp-card rounded-2xl p-6 sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-400">
            {dict['est.eyebrow']}
          </span>
          <h3 className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
            {dict['est.title']}
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            {dict['est.sub']}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {VOLUMES.map((vol) => (
              <button
                key={vol}
                type="button"
                onClick={() => setEmails(vol)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  emails === vol
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-[#07111f] dark:text-slate-200 dark:hover:border-slate-500'
                }`}
              >
                {vol.toLocaleString()} emails
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-700 dark:bg-[#07111f] lg:min-w-[300px]">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {dict['est.rec']}
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-4">
            <span className="text-2xl font-semibold text-slate-900 dark:text-white">{recommended.name}</span>
            <span className="text-2xl font-bold text-brand-700 dark:text-brand-400">${recommended.usdPrice}</span>
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {recommended.creditsLabel} • ~${perEmail} per email
          </div>

          <a
            href={registerUrl}
            className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400"
          >
            Select {recommended.name}
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
