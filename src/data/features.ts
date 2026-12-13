export interface PipelineStage {
  step: string;
  title: string;
  summary: string;
  detail: string;
  trace: string;
}

export const PIPELINE_STAGES: PipelineStage[] = [
  {
    step: '01',
    title: 'RFC Syntax, Punycode & Typo Intelligence',
    summary: 'Instant structural validation and common domain typo suggestions.',
    detail:
      'Normalizes internationalized domains (IDNA/Punycode), enforces strict RFC 5322 grammar, deduplicates bulk uploads automatically, and flags common domain typos like gmial.com.',
    trace: `$ syfer-stage 01 --syntax
> parse: "alex@acme-corp.com"
> rfc5322: PASS | idna: PASS | dedup: OK`,
  },
  {
    step: '02',
    title: 'Disposable, Burner & Alias Farming Shield',
    summary: 'Immediate Invalid (0) filtering before wasting DNS or SMTP cycles.',
    detail:
      'Matches curated disposable domain datasets, burner MX/PTR signatures, dummy SPF traps, gibberish free-provider +tags, and excessive dot-trick or canonical alias farming.',
    trace: `$ syfer-stage 02 --shield
> blocklist_match: false | dummy_spf: false
> alias_pattern: clean | verdict: CONTINUE`,
  },
  {
    step: '03',
    title: 'DNS, MX & PTR Resolution',
    summary: 'Authoritative mail exchanger discovery with zero false-negative penalties.',
    detail:
      'Resolves MX records with RFC-compliant A-record fallback. Legitimate domains without SPF or PTR records are never unfairly penalized—only confirmed burner signals are flagged.',
    trace: `$ syfer-stage 03 --dns
> MX[10]: mail.acme-corp.com (93.184.x.x)
> ipv4_resolved: true | ptr_burner_hit: false`,
  },
  {
    step: '04',
    title: 'Distributed Edge Queue Dispatch',
    summary: 'Redis-backed task batching across a multi-node edge worker fleet.',
    detail:
      'Large CSV lists and API bursts are split into balanced batches and dispatched to distributed edge workers over authenticated HTTPS polling.',
    trace: `$ syfer-stage 04 --dispatch
> queue: redis://task_pool | batch_size: 100
> assigned_node: edge-worker-04 (HTTPS poll)`,
  },
  {
    step: '05',
    title: 'Strict IPv4 (tcp4) SMTP Handshake',
    summary: 'Real HELO/EHLO, MAIL FROM, and RCPT TO verification over clean IPv4.',
    detail:
      'Every edge worker dials target mail servers strictly over IPv4 (tcp4) to avoid IPv6 RBL/Spamhaus noise and keep sender reputation signals consistent.',
    trace: `$ syfer-stage 05 --smtp tcp4:25
> HELO mail.syfer25.com -> 250 OK
> RCPT TO:<alex@acme-corp.com> -> 250 2.1.5 OK`,
  },
  {
    step: '06',
    title: 'Anti-Greylisting & Honest Scoring',
    summary: 'Dynamic retries and transparent Valid (100), Risky (50), or Invalid (0) output.',
    detail:
      'Automatically retries temporary greylist deferrals. Catch-all domains stay honestly labeled Risky (50) unless two-way directory checks (such as M365 Entra ID) prove deliverable or non-existent.',
    trace: `$ syfer-stage 06 --finalize
> greylist_retry: 0 | catch_all: false
> reachability: "valid" | score: 100`,
  },
];

export interface CapabilityCard {
  id: string;
  title: string;
  description: string;
  badge: string;
}

export const CAPABILITIES: CapabilityCard[] = [
  {
    id: 'bulk-csv',
    title: 'Bulk CSV Cleaning & Free Deduplication',
    description:
      'Drag-and-drop CSV lists, deduplicate repeated rows automatically, monitor live job progress, cancel running jobs cleanly, and export segmented Valid/Risky/Invalid results.',
    badge: 'Bulk Engine',
  },
  {
    id: 'realtime-api',
    title: 'Real-Time Single & Batch REST APIs',
    description:
      'Stop bad signups at the form boundary with /api/v1/verify/single or submit /api/v1/verify/batch payloads authenticated via X-API-Key.',
    badge: 'Developer First',
  },
  {
    id: 'disposable-defense',
    title: 'Throwaway & Alias Farming Defense',
    description:
      'Stops burner mailboxes, temporary inbox hosts, gibberish subaddress tags, and multi-variant Gmail dot-trick signups without blocking valid +billing tags.',
    badge: 'Fraud Shield',
  },
  {
    id: 'catch-all-honesty',
    title: 'Zero-Speculation Catch-All Honesty',
    description:
      'No guessed percentages from name heuristics. Catch-all domains remain transparently labeled Risky (50) unless verified by authoritative directory signals.',
    badge: 'Accuracy First',
  },
  {
    id: 'ipv4-fleet',
    title: 'IPv4-Only Distributed Edge Fleet',
    description:
      'Dedicated edge nodes execute SMTP handshakes over tcp4 with pooled concurrency and partitioned monthly result caching for rapid repeat lookups.',
    badge: 'Infrastructure',
  },
  {
    id: 'global-workspaces',
    title: 'Multi-Tenant Teams & Global Formatting',
    description:
      'Invite team members, enforce 6-character alphanumeric 2FA OTPs, view reports in 418+ IANA timezones, and display billing across 160+ ISO 4217 currencies.',
    badge: 'Enterprise Ready',
  },
];

export interface ScoreTier {
  label: string;
  score: string;
  tone: 'teal' | 'amber' | 'rose';
  meaning: string;
  guidance: string;
}

export const SCORE_TIERS: ScoreTier[] = [
  {
    label: 'Valid',
    score: '100',
    tone: 'teal',
    meaning: 'Confirmed deliverable via authoritative SMTP or directory verification.',
    guidance: 'Safe to send. Ideal for onboarding, transactional emails, and primary campaigns.',
  },
  {
    label: 'Risky',
    score: '50',
    tone: 'amber',
    meaning: 'Accept-all (catch-all) or role-based domain where mailbox existence cannot be guaranteed.',
    guidance: 'Segment separately or send cautiously—Syfer never fabricates fake confidence scores.',
  },
  {
    label: 'Invalid',
    score: '0',
    tone: 'rose',
    meaning: 'Confirmed non-existent mailbox, syntax failure, dead MX, disposable domain, or burner alias.',
    guidance: 'Suppress immediately to protect domain reputation and eliminate hard bounces.',
  },
];
