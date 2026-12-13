import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Filter,
  Lock,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Webhook,
} from 'lucide-react';

type ScreenId = 'bulk' | 'crm' | 'smtp' | 'webhooks';

const BULK_ROWS = [
  { email: 'elena.rostova@linear-ops.io', verdict: 'Valid', score: 100, reason: 'deliverable_mailbox', mx: 'aspmx.l.google.com' },
  { email: 'growth@atlas-ventures.co', verdict: 'Risky', score: 50, reason: 'catch_all_domain', mx: 'mx1.titan.email' },
  { email: 'promo2026@10minutemail.com', verdict: 'Invalid', score: 0, reason: 'disposable_domain', mx: 'blocked_pre_smtp' },
  { email: 'david.kim@stripe-partner.dev', verdict: 'Valid', score: 100, reason: 'deliverable_mailbox', mx: 'mxa.mailgun.org' },
  { email: 'hello@gmial.com', verdict: 'Invalid', score: 0, reason: 'domain_typo_detected', mx: 'mx_not_found' },
  { email: 'billing@northstar-saas.com', verdict: 'Risky', score: 50, reason: 'role_account', mx: 'inbound-smtp.us-east' },
] as const;

interface CrmConnector {
  id: string;
  name: string;
  contacts: string;
  cleanPct: string;
  enabled: boolean;
  autoSuppress: boolean;
  lastSync: string;
}

const INITIAL_CONNECTORS: CrmConnector[] = [
  { id: 'hubspot', name: 'HubSpot', contacts: '42,180', cleanPct: '98.9%', enabled: true, autoSuppress: true, lastSync: '4m ago' },
  { id: 'brevo', name: 'Brevo', contacts: '18,940', cleanPct: '99.2%', enabled: true, autoSuppress: true, lastSync: '19m ago' },
  { id: 'mailchimp', name: 'Mailchimp', contacts: '64,510', cleanPct: '97.8%', enabled: true, autoSuppress: false, lastSync: '1h ago' },
  { id: 'klaviyo', name: 'Klaviyo', contacts: '31,200', cleanPct: '99.4%', enabled: false, autoSuppress: true, lastSync: 'Paused' },
];

const SMTP_DOMAINS = [
  {
    domain: 'northstar.io',
    status: 'Deliverable (100)',
    tone: 'emerald',
    mxHost: '10 alt1.aspmx.l.google.com',
    ipv4: '142.250.153.26',
    spf: 'v=spf1 include:_spf.google.com ~all',
    greylist: '0 retries',
    steps: [
      { label: 'RFC 5322 & IDNA Syntax', state: 'PASS', ms: '2ms' },
      { label: 'Disposable & Alias Shield', state: 'CLEAN', ms: '4ms' },
      { label: 'DNS / MX / PTR Lookup', state: 'RESOLVED', ms: '16ms' },
      { label: 'IPv4 tcp4:25 RCPT TO', state: '250 2.1.5 OK', ms: '138ms' },
    ],
  },
  {
    domain: 'enterprise-hub.com',
    status: 'Catch-All Risky (50)',
    tone: 'sky',
    mxHost: '10 mx1.enterprise-hub.com',
    ipv4: '52.14.118.92',
    spf: 'v=spf1 include:spf.protection.outlook.com -all',
    greylist: '0 retries',
    steps: [
      { label: 'RFC 5322 & IDNA Syntax', state: 'PASS', ms: '2ms' },
      { label: 'Disposable & Alias Shield', state: 'CLEAN', ms: '3ms' },
      { label: 'DNS / MX / PTR Lookup', state: 'RESOLVED', ms: '21ms' },
      { label: 'IPv4 tcp4:25 Catch-All Probe', state: 'ACCEPT_ALL', ms: '154ms' },
    ],
  },
  {
    domain: 'mailinator.com',
    status: 'Disposable Invalid (0)',
    tone: 'rose',
    mxHost: '10 mail.mailinator.com',
    ipv4: 'Skipped (Pre-SMTP Shield)',
    spf: 'Blocklist Match #409',
    greylist: 'Short-circuited',
    steps: [
      { label: 'RFC 5322 & IDNA Syntax', state: 'PASS', ms: '2ms' },
      { label: 'Disposable & Alias Shield', state: 'BLOCKED', ms: '3ms' },
      { label: 'DNS / MX / PTR Lookup', state: 'SKIPPED', ms: '0ms' },
      { label: 'IPv4 tcp4:25 RCPT TO', state: 'SHIELDED', ms: '0ms' },
    ],
  },
];

const WEBHOOK_LOGS = [
  {
    id: 'evt_01JFK82M',
    event: 'bulk_job.completed',
    status: '200 OK',
    latency: '84ms',
    time: '17:02:14 UTC',
    signature: 'sha256=9f8e2c14b7a3...48d0',
    payload: `{
  "event": "bulk_job.completed",
  "job_id": "job_q4_prospects_992",
  "processed": 10000,
  "deduplicated": 1240,
  "summary": { "valid": 7800, "risky": 1400, "invalid": 800 }
}`,
  },
  {
    id: 'evt_01JFK79Q',
    event: 'single_verify.completed',
    status: '200 OK',
    latency: '142ms',
    time: '17:01:58 UTC',
    signature: 'sha256=3c41a0e9d2b1...91aa',
    payload: `{
  "event": "single_verify.completed",
  "email": "elena.rostova@linear-ops.io",
  "reachability": "valid",
  "score": 100,
  "transport": "ipv4_tcp4_25"
}`,
  },
  {
    id: 'evt_01JFK71P',
    event: 'bulk_job.cancelled',
    status: '200 OK',
    latency: '61ms',
    time: '16:58:09 UTC',
    signature: 'sha256=7b12f90a4e8c...22fe',
    payload: `{
  "event": "bulk_job.cancelled",
  "job_id": "job_draft_export_104",
  "processed_before_stop": 420,
  "unused_credits_refunded": 4580
}`,
  },
];

export default function InteractiveWorkspaceScreens() {
  const [screen, setScreen] = useState<ScreenId>('bulk');

  // Screen 1: Bulk CSV State
  const [verdictFilter, setVerdictFilter] = useState<'All' | 'Valid' | 'Risky' | 'Invalid'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Screen 2: CRM State
  const [connectors, setConnectors] = useState<CrmConnector[]>(INITIAL_CONNECTORS);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Screen 3: SMTP Inspector State
  const [domainIdx, setDomainIdx] = useState(0);

  // Screen 4: Webhook Logs State
  const [webhookIdx, setWebhookIdx] = useState(0);

  const filteredRows = BULK_ROWS.filter((r) => {
    const matchVerdict = verdictFilter === 'All' || r.verdict === verdictFilter;
    const matchQuery =
      !searchQuery.trim() ||
      r.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.reason.toLowerCase().includes(searchQuery.toLowerCase());
    return matchVerdict && matchQuery;
  });

  const toggleConnector = (id: string) => {
    setConnectors((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              enabled: !c.enabled,
              lastSync: !c.enabled ? 'Ready' : 'Paused',
            }
          : c
      )
    );
  };

  const toggleSuppress = (id: string) => {
    setConnectors((prev) =>
      prev.map((c) => (c.id === id ? { ...c, autoSuppress: !c.autoSuppress } : c))
    );
  };

  const triggerSync = (id: string) => {
    setSyncingId(id);
    window.setTimeout(() => {
      setConnectors((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, enabled: true, lastSync: 'Just now' } : c
        )
      );
      setSyncingId(null);
    }, 700);
  };

  const activeDomain = SMTP_DOMAINS[domainIdx];
  const activeWebhook = WEBHOOK_LOGS[webhookIdx];

  const navItems: { id: ScreenId; label: string; badge: string; Icon: typeof FileSpreadsheet }[] = [
    { id: 'bulk', label: 'Bulk CSV Queue', badge: '10k', Icon: FileSpreadsheet },
    { id: 'crm', label: 'CRM Auto-Sync', badge: '4 Apps', Icon: Database },
    { id: 'smtp', label: 'SMTP & DNS Trace', badge: 'tcp4', Icon: Server },
    { id: 'webhooks', label: 'Webhook Logs', badge: 'HMAC', Icon: Webhook },
  ];

  return (
    <div className="corp-card overflow-hidden rounded-2xl">
      {/* Crisp Browser / App Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-[#091120]">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>
          <span className="ml-2 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-600 dark:border-slate-800 dark:bg-[#0c1426] dark:text-slate-300">
            <Lock className="h-3 w-3 text-emerald-500" />
            evapp.syfer25.com/dashboard/{screen}
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
          Interactive UI Preview — Click to test
        </span>
      </div>

      {/* App Shell: Left Sidebar + Clear Main Screen */}
      <div className="grid lg:grid-cols-12">
        {/* Sidebar Navigation */}
        <aside className="border-b border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-[#081022] lg:col-span-3 lg:border-b-0 lg:border-r lg:p-4">
          <div className="mb-2 hidden px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 lg:block">
            Workspace Screens
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1">
            {navItems.map(({ id, label, badge, Icon }) => {
              const active = screen === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setScreen(id)}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                    active
                      ? 'bg-brand-600 text-white shadow-sm dark:bg-brand-500'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#0c1426] dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </span>
                  <span
                    className={`hidden rounded px-1.5 py-0.5 font-mono text-[10px] sm:inline-block ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {badge}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 hidden rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0c1426] lg:block">
            <div className="text-[11px] font-semibold text-slate-900 dark:text-white">
              Workspace Credits
            </div>
            <div className="mt-1 font-display text-xl font-bold text-brand-600 dark:text-brand-400">
              84,250
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Duplicates never billed
            </div>
          </div>
        </aside>

        {/* Active Interactive UI Screen */}
        <div className="bg-white p-5 sm:p-6 lg:col-span-9 dark:bg-[#0c1426]">
          {screen === 'bulk' && (
            <div className="space-y-4">
              {/* Top Job Summary Header */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#070d1b] sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      q4_enterprise_leads.csv
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Completed
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    10,000 rows processed · 1,240 duplicates removed free
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono dark:border-slate-700 dark:bg-[#0c1426]">
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">7,800</span> Valid
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono dark:border-slate-700 dark:bg-[#0c1426]">
                    <span className="text-sky-600 dark:text-sky-400 font-semibold">1,400</span> Risky
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono dark:border-slate-700 dark:bg-[#0c1426]">
                    <span className="text-rose-600 dark:text-rose-400 font-semibold">800</span> Invalid
                  </div>
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#070d1b]">
                  <Filter className="mx-1.5 h-3.5 w-3.5 text-slate-400" />
                  {(['All', 'Valid', 'Risky', 'Invalid'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setVerdictFilter(tier)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        verdictFilter === tier
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-brand-600 dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter email or reason..."
                    aria-label="Filter email or reason"
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-[#070d1b] dark:text-white sm:w-56"
                  />
                </div>
              </div>

              {/* Interactive Clean Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-[#070d1b] dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">Email</th>
                      <th className="px-4 py-2.5">Verdict</th>
                      <th className="px-4 py-2.5">Score</th>
                      <th className="px-4 py-2.5">Reason</th>
                      <th className="px-4 py-2.5">MX Host</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-slate-500 dark:text-slate-400">
                          No contacts match "{searchQuery}" under {verdictFilter}.
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((row) => {
                        const badge =
                          row.verdict === 'Valid'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                            : row.verdict === 'Risky'
                              ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'
                              : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
                        return (
                          <tr key={row.email} className="hover:bg-slate-50/70 dark:hover:bg-[#111c36]">
                            <td className="px-4 py-2.5 font-mono text-slate-900 dark:text-slate-100">{row.email}</td>
                            <td className="px-4 py-2.5">
                              <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge}`}>
                                {row.verdict}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 font-mono font-semibold text-slate-900 dark:text-white">{row.score}</td>
                            <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-300">{row.reason}</td>
                            <td className="px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400">{row.mx}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {screen === 'crm' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Connected CRM &amp; ESP Pipelines
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Toggle auto-suppression or trigger an instant list hygiene sync
                  </p>
                </div>
                <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  {connectors.filter((c) => c.enabled).length} of {connectors.length} active
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {connectors.map((c) => {
                  const isSyncing = syncingId === c.id;
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition dark:border-slate-800 dark:bg-[#070d1b]"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            {c.name}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {c.contacts} contacts · {c.cleanPct} clean
                          </div>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={c.enabled}
                          aria-label={`Toggle ${c.name} connector`}
                          onClick={() => toggleConnector(c.id)}
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                            c.enabled ? 'bg-brand-600 dark:bg-brand-500' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition ${
                              c.enabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs dark:border-slate-800">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={c.autoSuppress}
                            onChange={() => toggleSuppress(c.id)}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                          />
                          Auto-suppress invalid
                        </label>

                        <button
                          type="button"
                          onClick={() => triggerSync(c.id)}
                          disabled={isSyncing}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-700 dark:border-slate-700 dark:bg-[#0c1426] dark:text-slate-200"
                        >
                          <RefreshCw className={`h-3 w-3 ${isSyncing ? 'animate-spin text-brand-500' : ''}`} />
                          {isSyncing ? 'Syncing...' : c.lastSync}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {screen === 'smtp' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Live IPv4 DNS &amp; SMTP Diagnostics
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Select a target domain to inspect its stage-by-stage execution trace
                  </p>
                </div>

                <div className="inline-flex flex-wrap gap-1.5">
                  {SMTP_DOMAINS.map((d, idx) => (
                    <button
                      key={d.domain}
                      type="button"
                      onClick={() => setDomainIdx(idx)}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition ${
                        idx === domainIdx
                          ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950/60 dark:text-brand-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#070d1b] dark:text-slate-300'
                      }`}
                    >
                      {d.domain}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#070d1b] sm:grid-cols-3">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Verdict</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    {activeDomain.tone === 'emerald' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5 text-sky-500" />
                    )}
                    {activeDomain.status}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Primary MX</div>
                  <div className="mt-0.5 truncate font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    {activeDomain.mxHost}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">IPv4 Endpoint</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                    {activeDomain.ipv4}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {activeDomain.steps.map((st, i) => (
                  <div
                    key={st.label}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-[#070d1b]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-slate-100 font-mono text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        0{i + 1}
                      </span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">{st.label}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono">
                      <span className="text-[11px] text-slate-400">{st.ms}</span>
                      <span className="rounded bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                        {st.state}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {screen === 'webhooks' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Signed HMAC-SHA256 Webhook Delivery Logs
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click any delivery event to inspect the signed payload and header
                </p>
              </div>

              <div className="grid gap-4 lg:grid-cols-12">
                <div className="space-y-2 lg:col-span-5">
                  {WEBHOOK_LOGS.map((log, idx) => {
                    const selected = idx === webhookIdx;
                    return (
                      <button
                        key={log.id}
                        type="button"
                        onClick={() => setWebhookIdx(idx)}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-brand-500 bg-brand-50/50 dark:border-brand-400 dark:bg-brand-950/30'
                            : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-[#070d1b]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                            {log.event}
                          </span>
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            {log.status}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          <span>{log.time}</span>
                          <span>{log.latency}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="corp-code-panel rounded-xl p-4 lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 font-mono text-[11px]">
                    <span className="text-sky-300">X-Syfer-Signature</span>
                    <span className="text-slate-400">{activeWebhook.signature}</span>
                  </div>
                  <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-slate-200">
                    <code>{activeWebhook.payload}</code>
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
