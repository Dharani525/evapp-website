import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  XCircle,
} from 'lucide-react';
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

interface ProtocolStep {
  label: string;
  tag: string;
  ms: string;
  tone: 'pass' | 'warn' | 'fail' | 'skip';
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

function buildProtocolSteps(res: DemoResult): ProtocolStep[] {
  const syntaxOk = res.checks.syntax_valid;
  const blockedShield =
    res.reason === 'disposable_domain' ||
    res.reason === 'excessive_dot_trick' ||
    res.reason === 'gibberish_throwaway_tag';
  const typoMiss = res.reason === 'domain_typo_detected';

  return [
    {
      label: 'RFC 5322 Syntax',
      tag: syntaxOk ? 'PASS' : 'FAIL',
      ms: '2ms',
      tone: syntaxOk ? 'pass' : 'fail',
    },
    {
      label: 'Disposable & Alias Shield',
      tag: !syntaxOk ? 'SKIPPED' : blockedShield ? 'BLOCKED' : 'CLEAN',
      ms: !syntaxOk ? '0ms' : '4ms',
      tone: !syntaxOk ? 'skip' : blockedShield ? 'fail' : 'pass',
    },
    {
      label: 'DNS & MX Resolution',
      tag: !syntaxOk || blockedShield ? 'SKIPPED' : typoMiss ? 'NOT FOUND' : 'RESOLVED',
      ms: !syntaxOk || blockedShield ? '0ms' : '18ms',
      tone: !syntaxOk || blockedShield ? 'skip' : typoMiss ? 'fail' : 'pass',
    },
    {
      label: 'IPv4 tcp4:25 Handshake',
      tag:
        !syntaxOk || blockedShield || typoMiss
          ? 'SKIPPED'
          : res.checks.catch_all
            ? 'ACCEPT_ALL'
            : res.checks.role_account
              ? 'ROLE_250'
              : '250 OK',
      ms: !syntaxOk || blockedShield || typoMiss ? '0ms' : '134ms',
      tone:
        !syntaxOk || blockedShield || typoMiss
          ? 'skip'
          : res.reachability === 'risky'
            ? 'warn'
            : 'pass',
    },
    {
      label: 'Scoring Engine',
      tag: String(res.score),
      ms: '1ms',
      tone: res.reachability === 'valid' ? 'pass' : res.reachability === 'risky' ? 'warn' : 'fail',
    },
  ];
}

export default function EmailVerifierDemo({ registerUrl }: { registerUrl: string }) {
  const [input, setInput] = useState('alex@acme-corp.com');
  const [view, setView] = useState<'summary' | 'json'>('summary');
  const [result, setResult] = useState<DemoResult>(() => evaluatePreview('alex@acme-corp.com'));
  const [revealedCount, setRevealedCount] = useState<number>(5);
  const [isProbing, setIsProbing] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [lang, setLang] = useState<LangCode>('en');
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem('syfer-lang') as LangCode | null;
    if (stored && TRANSLATIONS[stored]) setLang(stored);
    const onLang = (e: Event) => {
      const next = (e as CustomEvent<LangCode>).detail;
      if (next && TRANSLATIONS[next]) setLang(next);
    };
    window.addEventListener('syfer:lang', onLang);
    return () => {
      window.removeEventListener('syfer:lang', onLang);
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const runProbe = (targetEmail: string) => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const nextResult = evaluatePreview(targetEmail);
    setResult(nextResult);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setRevealedCount(5);
      setIsProbing(false);
      return;
    }

    setIsProbing(true);
    setRevealedCount(1);

    for (let step = 2; step <= 5; step++) {
      const tid = window.setTimeout(() => {
        setRevealedCount(step);
        if (step === 5) setIsProbing(false);
      }, (step - 1) * 80);
      timersRef.current.push(tid);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runProbe(input);
  };

  const applyPreset = (email: string) => {
    setInput(email);
    runProbe(email);
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const steps = buildProtocolSteps(result);

  const statusConfig = {
    valid: {
      badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
      scoreText: 'text-emerald-400',
      label: 'Deliverable',
      Icon: CheckCircle2,
    },
    risky: {
      badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
      scoreText: 'text-amber-400',
      label: 'Risky',
      Icon: AlertTriangle,
    },
    invalid: {
      badge: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
      scoreText: 'text-rose-400',
      label: 'Invalid',
      Icon: XCircle,
    },
  }[result.reachability];

  const StatusIcon = statusConfig.Icon;

  return (
    <div className="bezel-frame hero-console-glow rounded-[9px]">
      <div className="overflow-hidden rounded-[8px] bg-[#07101C] text-slate-100">
        {/* Top Window Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.13] bg-[#0B1726] px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            </div>
            <div className="h-3.5 w-px bg-white/10" aria-hidden="true" />
            <span className="font-mono text-xs text-slate-300" translate="no">
              EV-Core v5.0 · evapp.syfer25.com
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 font-mono text-[11px] text-emerald-400 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              IPv4 tcp4:25
            </span>

            <div className="inline-flex rounded-lg border border-white/[0.16] bg-[#07090E] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setView('summary')}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition ${
                  view === 'summary'
                    ? 'bg-white text-[#05070C] shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Summary
              </button>
              <button
                type="button"
                onClick={() => setView('json')}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition ${
                  view === 'json'
                    ? 'bg-white text-[#05070C] shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                JSON
              </button>
            </div>
          </div>
        </div>

        {/* Two-Column Flagship Console Body */}
        <div className="grid divide-y divide-white/[0.13] md:grid-cols-12 md:divide-x md:divide-y-0">
          {/* Left Column: Input + Animated 5-Step Protocol Trace */}
          <div className="p-5 sm:p-6 md:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white">{dict['widget.title']}</div>
                <div className="font-mono text-[11px] text-slate-400">{dict['widget.subtitle']}</div>
              </div>
              {isProbing && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-brand-300" aria-live="polite">
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  Probing…
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <label htmlFor="hero-email-input" className="sr-only">
                Email address to verify
              </label>
              <input
                id="hero-email-input"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="off"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="name@company.com…"
                className="min-h-[44px] flex-1 rounded-xl border border-white/12 bg-[#131826] px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-400 transition-colors focus-visible:border-brand-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/40"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-brand-400 px-5 py-2.5 text-sm font-bold text-[#040A12] transition hover:bg-brand-300"
              >
                {dict['widget.verify']}
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] text-slate-400">{dict['widget.examples']}</span>
              {PRESETS.map((preset) => (
                <button
                  key={preset.email}
                  type="button"
                  onClick={() => applyPreset(preset.email)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    input === preset.email
                      ? 'border-brand-400/60 bg-brand-500/20 text-brand-200'
                      : 'border-white/[0.16] bg-white/[0.03] text-slate-300 hover:border-white/25 hover:bg-white/[0.07]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* 5-Step Live Protocol Trace */}
            <div className="mt-5 space-y-1.5 rounded-xl border border-white/[0.13] bg-[#07090F] p-3.5">
              {steps.map((step, idx) => {
                const isDone = idx < revealedCount;
                const isActive = isProbing && idx === revealedCount;

                const tagTone = !isDone
                  ? 'text-slate-500'
                  : step.tone === 'pass'
                    ? 'text-emerald-400'
                    : step.tone === 'warn'
                      ? 'text-amber-400'
                      : step.tone === 'fail'
                        ? 'text-rose-400'
                        : 'text-slate-400';

                return (
                  <div
                    key={step.label}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-xs transition-opacity duration-150 ${
                      isDone || isActive ? 'opacity-100' : 'opacity-35'
                    } ${isActive ? 'bg-white/[0.05]' : ''}`}
                  >
                    <div className="flex items-center gap-2.5">
                      {isActive ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-400" aria-hidden="true" />
                      ) : !isDone ? (
                        <span className="h-3.5 w-3.5 rounded-full border border-white/20" aria-hidden="true" />
                      ) : step.tone === 'pass' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      ) : step.tone === 'warn' ? (
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      ) : step.tone === 'fail' ? (
                        <XCircle className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                      ) : (
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-slate-500 mx-1" aria-hidden="true" />
                      )}
                      <span className="text-slate-200">{step.label}</span>
                    </div>

                    <div className="flex items-center gap-3 tabular-nums">
                      <span className={`font-semibold ${tagTone}`}>
                        {isDone ? step.tag : isActive ? 'WAIT' : '—'}
                      </span>
                      <span className="w-11 text-right text-[11px] text-slate-500">
                        {isDone ? step.ms : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Verdict Readout or Raw JSON */}
          <div className="flex flex-col justify-between bg-[#091320] p-5 sm:p-6 md:col-span-5" aria-live="polite">
            {view === 'summary' ? (
              <div>
                <div className="flex items-center justify-between border-b border-white/[0.13] pb-4">
                  <div>
                    <div className="font-mono text-[11px] text-slate-400">Verdict</div>
                    <span
                      className={`mt-1.5 inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-semibold ${statusConfig.badge}`}
                    >
                      <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {statusConfig.label}
                    </span>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-[11px] text-slate-400">Score</div>
                    <div className="mt-0.5 font-display text-3xl font-extrabold tabular-nums text-white">
                      <span className={statusConfig.scoreText}>{result.score}</span>
                      <span className="text-base font-medium text-slate-500">/100</span>
                    </div>
                  </div>
                </div>

                {/* Hairline Spec Ledger (no nested cards) */}
                <dl className="mt-3 divide-y divide-white/[0.07] text-xs">
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-slate-400">Reason</dt>
                    <dd className="truncate font-mono font-semibold text-slate-100">{result.reason}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-slate-400">SMTP Mode</dt>
                    <dd className="truncate font-mono font-semibold text-slate-100">{result.checks.smtp_mode}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-slate-400">Disposable</dt>
                    <dd className="font-semibold text-slate-100">
                      {result.checks.disposable ? 'Blocked' : 'No'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-slate-400">Catch-All / Role</dt>
                    <dd className="font-semibold text-slate-100">
                      {result.checks.catch_all ? 'Catch-All' : result.checks.role_account ? 'Role Account' : 'Standard'}
                    </dd>
                  </div>
                </dl>

                {/* Recommended Action Callout */}
                <div className="mt-3 rounded-lg border border-white/[0.13] bg-white/[0.03] px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
                  {result.did_you_mean ? (
                    <>
                      Typo detected — suggest{' '}
                      <code className="font-mono font-semibold text-amber-300">{result.did_you_mean}</code> before saving.
                    </>
                  ) : result.reachability === 'valid' ? (
                    'Safe to send — mailbox passed syntax, shield, MX, and IPv4 SMTP checks.'
                  ) : result.reachability === 'risky' ? (
                    'Segment separately — server accepts all mail or uses a shared role inbox.'
                  ) : (
                    'Suppress before sending — protects your domain from hard bounces.'
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="font-mono text-[11px] text-slate-400">POST /api/v1/verify/single</span>
                  <button
                    type="button"
                    onClick={copyJson}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/12 bg-white/[0.05] px-2.5 py-1 font-mono text-[11px] text-slate-200 transition hover:bg-white/[0.10]"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                    {copied ? 'Copied!' : 'Copy JSON'}
                  </button>
                </div>
                <div className="flex-1 rounded-xl border border-white/[0.13] bg-[#07090F] p-4">
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-200">
                    <code>{JSON.stringify(result, null, 2)}</code>
                  </pre>
                </div>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between border-t border-white/[0.13] pt-4 text-xs text-slate-400">
              <span>{dict['widget.footerNote']}</span>
              <a
                href={registerUrl}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-white transition hover:text-brand-300"
              >
                {dict['widget.runLive']}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
