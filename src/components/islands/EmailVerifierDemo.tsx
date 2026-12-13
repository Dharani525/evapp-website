import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, ArrowRight } from 'lucide-react';
import { TRANSLATIONS, type LangCode } from '@/data/i18n';

interface DemoResult {
  email: string;
  reachability: 'valid' | 'risky' | 'invalid';
  score: 100 | 50 | 0;
  reason: string;
  did_you_mean?: string;
  checks: {
    syntax_valid: boolean;
    disposable: boolean;
    role_account: boolean;
    subaddressed: boolean;
    catch_all: boolean;
    smtp_mode: string;
  };
}

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  'tempmail.com',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'tmaily.com',
  'throwawaymail.com',
]);

const TYPO_DOMAINS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'hotmal.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
};

const ROLE_PREFIXES = new Set([
  'info',
  'support',
  'admin',
  'sales',
  'noreply',
  'no-reply',
  'contact',
  'billing',
]);

const PRESETS: { label: string; email: string }[] = [
  { label: 'Valid', email: 'alex@acme-corp.com' },
  { label: 'Catch-All', email: 'info@catchall-domain.io' },
  { label: 'Disposable', email: 'temp@mailinator.com' },
  { label: 'Typo', email: 'sarah@gmial.com' },
];

function evaluatePreview(rawInput: string): DemoResult {
  const email = rawInput.trim().toLowerCase();
  const rfcSyntax = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

  if (!rfcSyntax) {
    return {
      email: email || '(empty)',
      reachability: 'invalid',
      score: 0,
      reason: 'syntax_invalid',
      checks: {
        syntax_valid: false,
        disposable: false,
        role_account: false,
        subaddressed: false,
        catch_all: false,
        smtp_mode: 'skipped_on_syntax_error',
      },
    };
  }

  const [localPart, domain] = email.split('@');
  const plusIndex = localPart.indexOf('+');
  const subaddressed = plusIndex > -1;
  const tag = subaddressed ? localPart.slice(plusIndex + 1) : '';
  const baseLocal = subaddressed ? localPart.slice(0, plusIndex) : localPart;
  const dotCount = (baseLocal.match(/\./g) || []).length;

  const isGmail = domain === 'gmail.com' || domain === 'googlemail.com';
  const looksGibberishTag =
    subaddressed && tag.length >= 6 && /\d/.test(tag) && !/^(billing|work|news|shop|dev|test)$/i.test(tag);

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      email,
      reachability: 'invalid',
      score: 0,
      reason: 'disposable_domain',
      checks: {
        syntax_valid: true,
        disposable: true,
        role_account: false,
        subaddressed,
        catch_all: false,
        smtp_mode: 'skipped_disposable_shield',
      },
    };
  }

  if (TYPO_DOMAINS[domain]) {
    return {
      email,
      reachability: 'invalid',
      score: 0,
      reason: 'domain_typo_detected',
      did_you_mean: `${localPart}@${TYPO_DOMAINS[domain]}`,
      checks: {
        syntax_valid: true,
        disposable: false,
        role_account: false,
        subaddressed,
        catch_all: false,
        smtp_mode: 'skipped_mx_not_found',
      },
    };
  }

  if (isGmail && (dotCount >= 3 || looksGibberishTag)) {
    return {
      email,
      reachability: 'invalid',
      score: 0,
      reason: dotCount >= 3 ? 'excessive_dot_trick' : 'gibberish_throwaway_tag',
      checks: {
        syntax_valid: true,
        disposable: true,
        role_account: false,
        subaddressed,
        catch_all: false,
        smtp_mode: 'skipped_alias_shield',
      },
    };
  }

  const isCatchAllDemo = domain.includes('catchall');
  const isRole = ROLE_PREFIXES.has(baseLocal);

  if (isCatchAllDemo || isRole) {
    return {
      email,
      reachability: 'risky',
      score: 50,
      reason: isCatchAllDemo ? 'catch_all_domain' : 'role_account',
      checks: {
        syntax_valid: true,
        disposable: false,
        role_account: isRole,
        subaddressed,
        catch_all: isCatchAllDemo,
        smtp_mode: 'ipv4_tcp4_handshake',
      },
    };
  }

  return {
    email,
    reachability: 'valid',
    score: 100,
    reason: 'deliverable_mailbox',
    checks: {
      syntax_valid: true,
      disposable: false,
      role_account: false,
      subaddressed,
      catch_all: false,
      smtp_mode: 'ipv4_tcp4_handshake',
    },
  };
}

export default function EmailVerifierDemo({ registerUrl }: { registerUrl: string }) {
  const [input, setInput] = useState('alex@acme-corp.com');
  const [view, setView] = useState<'summary' | 'json'>('summary');
  const [result, setResult] = useState<DemoResult>(() => evaluatePreview('alex@acme-corp.com'));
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setResult(evaluatePreview(input));
  };

  const applyPreset = (email: string) => {
    setInput(email);
    setResult(evaluatePreview(email));
  };

  const statusConfig = {
    valid: {
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
      label: 'Deliverable',
      Icon: CheckCircle2,
    },
    risky: {
      badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
      label: 'Risky',
      Icon: AlertTriangle,
    },
    invalid: {
      badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
      label: 'Invalid',
      Icon: XCircle,
    },
  }[result.reachability];

  const StatusIcon = statusConfig.Icon;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-elevated dark:border-slate-800 dark:bg-[#0d1b2e] dark:shadow-elevated-dark">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            {dict['widget.title']}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{dict['widget.subtitle']}</div>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs dark:border-slate-700 dark:bg-[#07111f]">
          <button
            type="button"
            onClick={() => setView('summary')}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              view === 'summary'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#13253e] dark:text-white'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Summary
          </button>
          <button
            type="button"
            onClick={() => setView('json')}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              view === 'json'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#13253e] dark:text-white'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            JSON
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <label htmlFor="hero-email-input" className="sr-only">
          Email address to verify
        </label>
        <input
          id="hero-email-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="name@company.com"
          className="h-11 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 dark:border-slate-700 dark:bg-[#07111f] dark:text-white dark:placeholder-slate-500 dark:focus:border-brand-400"
        />
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400"
        >
          {dict['widget.verify']}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-slate-500 dark:text-slate-400">{dict['widget.examples']}</span>
        {PRESETS.map((preset) => (
          <button
            key={preset.email}
            type="button"
            onClick={() => applyPreset(preset.email)}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
              input === preset.email
                ? 'border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-700 dark:bg-brand-900/50 dark:text-brand-300'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#081526] dark:text-slate-300 dark:hover:bg-[#10233d]'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {view === 'summary' ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#07111f]">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${statusConfig.badge}`}
            >
              <StatusIcon className="h-3.5 w-3.5" />
              {statusConfig.label}
            </span>
            <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
              Score: {result.score}/100
            </span>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Reason</dt>
              <dd className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100">{result.reason}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">SMTP Mode</dt>
              <dd className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100">{result.checks.smtp_mode}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Disposable</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                {result.checks.disposable ? 'Blocked' : 'No'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Catch-All / Role</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                {result.checks.catch_all ? 'Catch-All' : result.checks.role_account ? 'Role Account' : 'Standard'}
              </dd>
            </div>
          </dl>

          {result.did_you_mean && (
            <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
              Suggested correction: <code className="font-mono font-semibold">{result.did_you_mean}</code>
            </div>
          )}
        </div>
      ) : (
        <div className="corp-code-panel mt-4 rounded-xl p-3.5">
          <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-200">
            <code>{JSON.stringify(result, null, 2)}</code>
          </pre>
        </div>
      )}

      <div className="mt-3.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{dict['widget.footerNote']}</span>
        <a
          href={registerUrl}
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand-700 hover:text-brand-800 dark:text-brand-400 dark:hover:text-brand-300"
        >
          {dict['widget.runLive']}
          <ArrowRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
