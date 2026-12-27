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
    title: 'Syntax, Domain & Typo Checks',
    summary: 'Catch formatting errors, clean duplicates, and spot domain typos before deeper checks run.',
    detail:
      'We validate strict RFC 5322 syntax, handle international domains (IDNA/Punycode), remove duplicate rows from bulk uploads for free, and catch common typos like gmial.com right away.',
    trace: `$ syfer-stage 01 --syntax
> parse: "alex@acme-corp.com"
> rfc5322: PASS | idna: PASS | dedup: OK`,
  },
  {
    step: '02',
    title: 'Disposable & Alias Farming Shield',
    summary: 'Block throwaway inboxes and fake signup aliases immediately—scoring them Invalid (0) up front.',
    detail:
      'We filter out known disposable domains, burner MX/PTR servers, dummy SPF traps, gibberish +tags, and Gmail dot-trick abuse—while letting legitimate addresses like +billing through.',
    trace: `$ syfer-stage 02 --shield
> blocklist_match: false | dummy_spf: false
> alias_pattern: clean | verdict: CONTINUE`,
  },
  {
    step: '03',
    title: 'DNS, MX & PTR Lookups',
    summary: 'Confirm the domain can actually receive mail without unfairly penalizing valid senders.',
    detail:
      'We resolve authoritative MX records with RFC-compliant A-record fallback. Unlike rigid checkers, we never mark legitimate domains invalid just for missing optional SPF or PTR records.',
    trace: `$ syfer-stage 03 --dns
> MX[10]: mail.acme-corp.com (93.184.x.x)
> ipv4_resolved: true | ptr_burner_hit: false`,
  },
  {
    step: '04',
    title: 'Distributed Edge Dispatch',
    summary: 'Split large lists and API spikes across our distributed worker fleet for fast turnaround.',
    detail:
      'We batch your CSV uploads and high-volume API traffic through Redis-backed queues and route them over authenticated HTTPS to dedicated edge nodes.',
    trace: `$ syfer-stage 04 --dispatch
> queue: redis://task_pool | batch_size: 100
> assigned_node: edge-worker-04 (HTTPS poll)`,
  },
  {
    step: '05',
    title: 'Clean IPv4 SMTP Handshakes',
    summary: 'Talk directly to the recipient mail server over clean IPv4—never noisy IPv6 pools.',
    detail:
      'Every edge worker runs real HELO/EHLO, MAIL FROM, and RCPT TO checks strictly over IPv4 (tcp4), avoiding IPv6 blocklist noise and giving you consistent, trustworthy results.',
    trace: `$ syfer-stage 05 --smtp tcp4:25
> HELO mail.syfer25.com -> 250 OK
> RCPT TO:<alex@acme-corp.com> -> 250 2.1.5 OK`,
  },
  {
    step: '06',
    title: 'Anti-Greylisting & Honest Scoring',
    summary: 'Retry temporary deferrals automatically and return a clear Valid (100), Risky (50), or Invalid (0) verdict.',
    detail:
      'When a mail server greylists a check, we wait and retry automatically. Catch-all domains stay honestly labeled Risky (50) unless authoritative directory checks (such as M365 Entra ID) prove the mailbox exists or not.',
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
      'Drop in your CSV, and we strip out duplicates before you spend a single credit. Track progress live, cancel anytime, and export clean Valid, Risky, and Invalid segments.',
    badge: 'Bulk Cleaning',
  },
  {
    id: 'realtime-api',
    title: 'Real-Time Single & Batch REST API',
    description:
      'Stop fake signups right at your form with /api/v1/verify/single, or check whole batches through /api/v1/verify/batch using simple X-API-Key auth.',
    badge: 'Developer Ready',
  },
  {
    id: 'disposable-defense',
    title: 'Throwaway & Alias Abuse Shield',
    description:
      'Keep burner inboxes, temporary domains, gibberish subaddress tags, and Gmail dot-trick signups out of your CRM—without blocking valid +billing addresses.',
    badge: 'Signup Defense',
  },
  {
    id: 'catch-all-honesty',
    title: 'Honest Catch-All Scoring',
    description:
      'We never guess deliverability from a contact’s name. Unverifiable catch-all domains stay clearly marked Risky (50) unless direct directory signals prove otherwise.',
    badge: 'Zero Guesswork',
  },
  {
    id: 'ipv4-fleet',
    title: 'IPv4-Only Distributed Edge Fleet',
    description:
      'Our dedicated edge nodes run every SMTP check over clean IPv4 (tcp4) with pooled concurrency and monthly result caching for fast repeat lookups.',
    badge: 'Infrastructure',
  },
  {
    id: 'global-workspaces',
    title: 'Team Workspaces & Global Reporting',
    description:
      'Invite teammates, protect logins with 6-character alphanumeric 2FA, view reports across 418+ IANA timezones, and display billing in 160+ ISO 4217 currencies.',
    badge: 'Built for Teams',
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
    meaning: 'Confirmed active through live SMTP or authoritative directory verification.',
    guidance: 'Ready to send. Use confidently for onboarding, transactional emails, and core campaigns.',
  },
  {
    label: 'Risky',
    score: '50',
    tone: 'amber',
    meaning: 'Accept-all (catch-all) or role-based inbox where no verifier can guarantee the mailbox exists.',
    guidance: 'Segment separately and send carefully. We never invent fake confidence scores just to look good.',
  },
  {
    label: 'Invalid',
    score: '0',
    tone: 'rose',
    meaning: 'Dead mailbox, syntax mistake, missing MX record, throwaway domain, or burner alias.',
    guidance: 'Remove right away to protect your sender reputation and stop hard bounces.',
  },
];
