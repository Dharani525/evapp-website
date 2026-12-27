import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileUp,
  Search,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';

type RowCategory = 'clean' | 'typo' | 'disposable' | 'role' | 'invalid' | 'duplicate';

interface AnalyzedRow {
  id: number;
  raw: string;
  normalized: string;
  category: RowCategory;
  note: string;
  suggestion?: string;
}

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'dispostable.com',
  'getnada.com',
  'fakeinbox.com',
  'maildrop.cc',
  'throwaway.email',
  'mohmal.com',
  'mintemail.com',
]);

const ROLE_PREFIXES = new Set([
  'admin',
  'info',
  'support',
  'sales',
  'contact',
  'billing',
  'noreply',
  'no-reply',
  'hello',
  'hr',
  'team',
  'office',
  'help',
  'postmaster',
  'webmaster',
]);

const TYPO_MAP: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.om': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yhaoo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'hotmial.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'iclould.com': 'icloud.com',
  'icoud.com': 'icloud.com',
  'protomail.com': 'protonmail.com',
};

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

const SAMPLE_LIST = [
  'sarah.chen@acme-corp.com',
  'marcus.reed@northstar.io',
  'sarah.chen@acme-corp.com',
  'alex.kim@gmial.com',
  'priya.patel@brightlabs.co',
  'burner99@mailinator.com',
  'info@acme-corp.com',
  'taylor@yaho.com',
  'not-an-email@@broken',
  'dev@northstar.io',
  'test-user@yopmail.com',
  'support@brightlabs.co',
  'marcus.reed@northstar.io',
  'jordan@outlok.com',
  'elena.rossi@verve.design',
].join('\n');

const CATEGORY_META: Record<RowCategory, { label: string; badgeClass: string }> = {
  clean: {
    label: 'Ready',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  typo: {
    label: 'Typo',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  },
  disposable: {
    label: 'Disposable',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  },
  role: {
    label: 'Role',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
  },
  invalid: {
    label: 'Invalid',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  },
  duplicate: {
    label: 'Duplicate',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/[0.16]',
  },
};

function parseEmails(rawText: string): string[] {
  return rawText
    .split(/[\r\n,;]+/)
    .map((entry) => entry.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);
}

export default function ListDeduplicatorTool() {
  const [rawInput, setRawInput] = useState<string>(SAMPLE_LIST);
  const [filter, setFilter] = useState<'all' | RowCategory>('all');
  const [query, setQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [dragging, setDragging] = useState<boolean>(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const analysis = useMemo(() => {
    const tokens = parseEmails(rawInput);
    const seen = new Set<string>();
    const rows: AnalyzedRow[] = [];

    const counts: Record<RowCategory, number> = {
      clean: 0,
      typo: 0,
      disposable: 0,
      role: 0,
      invalid: 0,
      duplicate: 0,
    };

    tokens.forEach((raw, idx) => {
      const normalized = raw.toLowerCase();

      if (seen.has(normalized)) {
        counts.duplicate += 1;
        rows.push({
          id: idx,
          raw,
          normalized,
          category: 'duplicate',
          note: 'Removed free before SMTP check',
        });
        return;
      }

      if (!EMAIL_REGEX.test(normalized) || normalized.includes('..')) {
        seen.add(normalized);
        counts.invalid += 1;
        rows.push({
          id: idx,
          raw,
          normalized,
          category: 'invalid',
          note: 'Failed RFC syntax check',
        });
        return;
      }

      seen.add(normalized);
      const [local, domain] = normalized.split('@');

      if (TYPO_MAP[domain]) {
        const suggestion = `${local}@${TYPO_MAP[domain]}`;
        counts.typo += 1;
        rows.push({
          id: idx,
          raw,
          normalized,
          category: 'typo',
          note: `Did you mean ${suggestion}?`,
          suggestion,
        });
        return;
      }

      if (DISPOSABLE_DOMAINS.has(domain)) {
        counts.disposable += 1;
        rows.push({
          id: idx,
          raw,
          normalized,
          category: 'disposable',
          note: 'Known throwaway domain',
        });
        return;
      }

      const baseLocal = local.split('+')[0];
      if (ROLE_PREFIXES.has(baseLocal)) {
        counts.role += 1;
        rows.push({
          id: idx,
          raw,
          normalized,
          category: 'role',
          note: 'Shared inbox (lower engagement)',
        });
        return;
      }

      counts.clean += 1;
      rows.push({
        id: idx,
        raw,
        normalized,
        category: 'clean',
        note: 'Unique & syntax valid',
      });
    });

    const uniqueClean = rows.filter((r) => r.category === 'clean' || r.category === 'role');
    return { total: tokens.length, rows, counts, uniqueClean };
  }, [rawInput]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return analysis.rows.filter((row) => {
      if (filter !== 'all' && row.category !== filter) return false;
      if (q && !row.normalized.includes(q) && !row.note.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [analysis.rows, filter, query]);

  const handleFixTypos = () => {
    const fixed = parseEmails(rawInput).map((entry) => {
      const lower = entry.toLowerCase();
      const parts = lower.split('@');
      if (parts.length === 2 && TYPO_MAP[parts[1]]) {
        return `${parts[0]}@${TYPO_MAP[parts[1]]}`;
      }
      return entry;
    });
    setRawInput(fixed.join('\n'));
  };

  const handleCopyClean = async () => {
    const text = analysis.uniqueClean.map((r) => r.normalized).join('\n');
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const handleDownloadCsv = () => {
    const header = 'email,status,note\n';
    const body = analysis.uniqueClean
      .map((r) => `"${r.normalized}","${r.category}","${r.note}"`)
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'syfer25-cleaned-preview.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const extracted = reader.result
          .slice(0, 50000)
          .match(/[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+/g);
        setRawInput(extracted && extracted.length ? extracted.join('\n') : reader.result.slice(0, 12000));
        setFilter('all');
      }
    };
    reader.readAsText(file);
  };

  const estCreditSavings = (analysis.counts.duplicate + analysis.counts.invalid) * 0.004;

  return (
    <div className="corp-card overflow-hidden rounded-2xl">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-300 bg-slate-50 px-6 py-4 dark:border-white/[0.16] dark:bg-[#0B1422]">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-4 w-4 text-brand-600 dark:text-brand-400" />
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            Free Instant List Pre-Cleaner
          </span>
          <span className="hidden rounded-md border border-slate-300 bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:border-white/[0.16] dark:bg-white/[0.04] dark:text-slate-300 sm:inline-block">
            100% browser-side
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRawInput(SAMPLE_LIST)}
            className="cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 dark:border-white/[0.16] dark:bg-[#0F1724] dark:text-slate-200 dark:hover:border-white/25"
          >
            Load sample
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 dark:border-white/[0.16] dark:bg-[#0F1724] dark:text-slate-200 dark:hover:border-white/25"
          >
            <FileUp className="h-3.5 w-3.5" />
            Upload CSV
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.txt"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) loadFile(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => setRawInput('')}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-300 hover:text-rose-700 dark:border-white/[0.16] dark:bg-[#0F1724] dark:text-slate-400 dark:hover:text-rose-400"
            aria-label="Clear list"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid lg:grid-cols-12">
        {/* Left: Paste / Drop Input */}
        <div
          className={`border-b border-slate-300 p-6 dark:border-white/[0.16] lg:col-span-5 lg:border-b-0 lg:border-r ${
            dragging ? 'bg-brand-50/70 dark:bg-brand-950/30' : 'bg-white dark:bg-[#0F1724]'
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) loadFile(file);
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="syfer-dedup-input" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Paste emails or drop a CSV / TXT file
            </label>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {analysis.total} rows
            </span>
          </div>

          <textarea
            id="syfer-dedup-input"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            rows={10}
            spellCheck={false}
            placeholder="name@company.com&#10;another@domain.org"
            className="mt-3 w-full resize-none rounded-lg border border-slate-300 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-800 transition focus:border-brand-500 focus:bg-white focus:outline-none dark:border-white/[0.16] dark:bg-[#07101C] dark:text-slate-200 dark:focus:border-brand-400"
          />

          {/* Compact Summary Metrics */}
          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 dark:border-white/[0.16] dark:bg-[#07101C]">
              <div className="font-display text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {analysis.uniqueClean.length}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400">Clean unique</div>
            </div>
            <div className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 dark:border-white/[0.16] dark:bg-[#07101C]">
              <div className="font-display text-xl font-bold tabular-nums text-brand-700 dark:text-brand-400">
                {analysis.counts.duplicate}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400">Duplicates cut</div>
            </div>
            <div className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 dark:border-white/[0.16] dark:bg-[#07101C]">
              <div className="font-display text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                {analysis.counts.disposable + analysis.counts.invalid}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400">Bad / burner</div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>
              Est. pre-check savings:{' '}
              <strong className="font-mono text-slate-900 dark:text-white">
                ${estCreditSavings.toFixed(2)}
              </strong>{' '}
              (before SMTP)
            </span>
          </div>
        </div>

        {/* Right: Filterable Live Results */}
        <div className="flex flex-col bg-white p-6 dark:bg-[#0F1724] lg:col-span-7">
          {/* Filter Tabs + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', `All (${analysis.total})`],
                  ['clean', `Ready (${analysis.counts.clean})`],
                  ['typo', `Typos (${analysis.counts.typo})`],
                  ['disposable', `Disposable (${analysis.counts.disposable})`],
                  ['role', `Role (${analysis.counts.role})`],
                  ['invalid', `Invalid (${analysis.counts.invalid})`],
                  ['duplicate', `Dupes (${analysis.counts.duplicate})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                    filter === key
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-600 hover:border-slate-400 dark:border-white/[0.16] dark:bg-[#07101C] dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Search + Action Bar */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search emails or notes..."
                className="w-full rounded-md border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 transition focus:border-brand-500 focus:bg-white focus:outline-none dark:border-white/[0.16] dark:bg-[#07101C] dark:text-slate-200"
              />
            </div>

            {analysis.counts.typo > 0 && (
              <button
                type="button"
                onClick={handleFixTypos}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Fix {analysis.counts.typo} {analysis.counts.typo === 1 ? 'typo' : 'typos'}
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyClean}
              disabled={!analysis.uniqueClean.length}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[0.16] dark:bg-[#07101C] dark:text-slate-200"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy clean'}
            </button>

            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={!analysis.uniqueClean.length}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-brand-500 dark:hover:bg-brand-400"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>

          {/* Clean Scrollable Results Table */}
          <div className="mt-4 max-h-[290px] overflow-y-auto rounded-lg border border-slate-300 dark:border-white/[0.16]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-slate-300 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-white/[0.16] dark:bg-[#0B1422] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Address</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="hidden px-4 py-2.5 sm:table-cell">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                      No matching addresses. Paste emails on the left or click Load sample.
                    </td>
                  </tr>
                ) : (
                  filteredRows.slice(0, 100).map((row) => {
                    const meta = CATEGORY_META[row.category];
                    return (
                      <tr key={row.id} className="transition-colors hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5 font-mono text-[11px] text-slate-800 dark:text-slate-200">
                          {row.raw}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="hidden px-4 py-2.5 text-[11px] text-slate-600 dark:text-slate-400 sm:table-cell">
                          {row.note}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {filteredRows.length > 100 && (
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Showing first 100 of {filteredRows.length} rows — Export CSV includes all {analysis.uniqueClean.length} clean unique addresses.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
