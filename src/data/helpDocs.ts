export interface HelpCodeExample {
  label: string;
  code: string;
}

export interface HelpArticle {
  id: string;
  title: string;
  readTime: string;
  summary: string;
  overview: string;
  steps: string[];
  codeExample?: HelpCodeExample;
  keyTakeaways?: string[];
  note?: string;
}

export interface HelpCategory {
  id: string;
  title: string;
  description: string;
  badge: string;
  articles: HelpArticle[];
}

export const HELP_CATEGORIES: HelpCategory[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    badge: 'Workspace Setup',
    description:
      'Create your SYFER25 workspace, configure timezone & currency defaults, secure logins with 2FA, and invite teammates.',
    articles: [
      {
        id: 'create-workspace',
        title: 'Creating a Workspace & Signing In',
        readTime: '3 min read',
        summary: 'Register at evapp.syfer25.com/register with email OTP verification and role-based workspace ownership.',
        overview:
          'Every SYFER25 account lives inside an isolated multi-tenant workspace. The user who creates the workspace becomes the workspace owner with full administrative permissions over team invites, API keys, CRM integrations, and billing settings.',
        steps: [
          'Open https://evapp.syfer25.com/register and enter your full name, workspace title, business email address, and strong password.',
          'Check your inbox for the 6-character alphanumeric registration OTP and submit it to verify ownership and activate your workspace.',
          'Sign in at https://evapp.syfer25.com/login and navigate to Settings → Security to enable personal 2-Step Verification (6-character alphanumeric OTP, case-insensitive).',
        ],
        keyTakeaways: [
          'Each workspace maintains strict tenant_id isolation across jobs, caches, and API keys.',
          '2FA codes accept 6 alphanumeric characters (0–9, A–Z) and are case-insensitive for fast entry.',
        ],
      },
      {
        id: 'timezone-and-currency',
        title: 'Configuring Timezone & Workspace Currency',
        readTime: '2 min read',
        summary: 'Customize report timestamps across 418+ IANA timezones and lock your workspace billing currency across 160+ ISO 4217 codes.',
        overview:
          'SYFER25 keeps timestamps accurate across distributed teams while protecting financial audit consistency at the workspace level.',
        steps: [
          'New user profiles default to UTC until you select your preferred timezone under Settings → Profile or Settings → Account → General.',
          'Search any of the 418+ IANA timezones by city or abbreviation (such as IST, EST, PST, or GST) with a live clock preview.',
          'Choose your workspace billing currency once under Settings → Account across 160+ ISO 4217 currencies; once saved, the currency locks to preserve invoice integrity.',
        ],
        note: 'Country remains editable anytime under Settings → Account. If your organization ever needs to change a locked billing currency, contact support from the portal.',
      },
      {
        id: 'team-invites',
        title: 'Inviting Team Members',
        readTime: '2 min read',
        summary: 'Collaborate inside one shared tenant workspace with isolated permissions and inherited billing currency.',
        overview:
          'Add marketing ops, growth engineers, or developers to your workspace so everyone shares the same verification credit pool and job history.',
        steps: [
          'Open Settings → Team inside https://evapp.syfer25.com and enter your teammate’s email address.',
          'Your teammate receives an invite link pointing to /accept-invite where they set their password and personal timezone.',
          'Invited users automatically inherit the workspace’s locked billing currency and tenant isolation.',
        ],
      },
    ],
  },
  {
    id: 'understanding-results',
    title: 'Understanding Results',
    badge: 'Scoring & Accuracy',
    description:
      'Interpret Valid (100), Risky (50), and Invalid (0) statuses, catch-all honesty, disposable defense, and anti-greylisting.',
    articles: [
      {
        id: 'status-codes',
        title: 'Valid (100), Risky (50), and Invalid (0) Explained',
        readTime: '4 min read',
        summary: 'SYFER25 uses a strict 3-tier scoring model with zero speculative confidence guessing.',
        overview:
          'Deliverability platforms live and die by honesty. Instead of fabricating arbitrary scores on unverifiable servers, SYFER25 classifies every email into one of three deterministic states.',
        steps: [
          'Valid (100): Confirmed deliverable via an authoritative IPv4 SMTP handshake or verified directory check. Safe for onboarding, transactional mail, and primary campaigns.',
          'Risky (50): Accept-all (catch-all) or role-based address (e.g., info@, support@) where the mail server accepts all recipients without confirming an individual mailbox.',
          'Invalid (0): Confirmed non-existent mailbox, RFC syntax error, dead/missing MX, disposable domain, or throwaway alias. Suppress immediately.',
        ],
        codeExample: {
          label: 'Sample JSON Verdict',
          code: `{
  "email": "alex@acme-corp.com",
  "reachability": "valid",
  "score": 100,
  "syntax_valid": true,
  "disposable": false,
  "catch_all": false,
  "mx_found": true
}`,
        },
        note: 'Catch-all domains remain honestly labeled Risky (50) unless concrete two-way directory checks (such as Microsoft 365 Entra ID) confirm Valid (100) or Invalid (0).',
      },
      {
        id: 'disposable-and-alias-shield',
        title: 'Disposable Domains & Alias Farming Protection',
        readTime: '3 min read',
        summary: 'Stop temporary inboxes and gibberish free-provider aliases while keeping legitimate +tags safe.',
        overview:
          'Abuse signups often rely on temporary inbox providers, dummy DNS records, or automated alias permutations. SYFER25 filters these out before wasting SMTP handshakes.',
        steps: [
          'Curated disposable domains, dummy SPF traps (e.g., 1.1.1.1 or 127.0.0.1 without legitimate includes), and burner MX/PTR hits finalize immediately as Invalid (0).',
          'Gibberish +tags and excessive Gmail dot-trick variants (>= 3 dots or bulk canonical alias farming within a job) are flagged and blocked.',
          'Readable subaddressed emails such as john+billing@gmail.com are preserved with a subaddressed flag—never falsely rejected.',
        ],
      },
      {
        id: 'greylisting-and-dns',
        title: 'Anti-Greylisting & Fair DNS Rules',
        readTime: '3 min read',
        summary: 'Temporary deferrals are retried dynamically, MX pacing protects target servers, and Unknown results are automatically refunded.',
        overview:
          'Many corporate mail servers intentionally defer unknown senders on the first connection attempt (greylisting) or limit concurrent SMTP connections per MX.',
        steps: [
          'When a destination MX returns a temporary 4xx greylisting deferral, edge workers schedule dynamic retries with per-MX pacing instead of prematurely failing the check.',
          'Every edge SMTP probe dials strictly over IPv4 (tcp4:25), backed by canary-verified RBL & FCrDNS fleet monitoring and multi-domain quorum block guards.',
          'Any address that still resolves as Unknown after retries is automatically refunded back to your workspace credit balance.',
        ],
      },
    ],
  },
  {
    id: 'bulk-verification',
    title: 'Bulk CSV Verification',
    badge: 'List Cleaning',
    description:
      'Upload CSV lists, remove duplicates automatically at zero cost, monitor live progress, and export clean segments.',
    articles: [
      {
        id: 'csv-upload-dedup',
        title: 'Uploading a CSV List & Free Deduplication',
        readTime: '3 min read',
        summary: 'Duplicate email addresses are automatically stripped before verification dispatch so you never pay twice.',
        overview:
          'Cleaning large CRM exports or event signups takes less than a minute. SYFER25 inspects your CSV client-side first so you see duplicate counts before spending a single credit.',
        steps: [
          'Navigate to Dashboard → Verify → Bulk in https://evapp.syfer25.com/dashboard/verify.',
          'Drag and drop your CSV file; duplicate rows are detected automatically and stripped at zero credit cost when deduplication is enabled.',
          'Click Verify to queue the deduplicated batch through Redis across the distributed IPv4 edge worker fleet.',
        ],
        codeExample: {
          label: 'Supported CSV Format',
          code: `email,first_name,company
sarah.chen@northstar.io,Sarah,Northstar
sales@enterprise-hub.com,Sales,Enterprise Hub
alex@acme-corp.com,Alex,Acme Corp`,
        },
      },
      {
        id: 'job-monitoring-cancel',
        title: 'Monitoring Progress, Cancelling & Exporting',
        readTime: '2 min read',
        summary: 'Track real-time completion counts, safely cancel active jobs, and download filtered Valid/Risky/Invalid CSVs.',
        overview:
          'Long-running bulk jobs update live in your portal without requiring page refreshes, and you remain in full control if you upload the wrong file.',
        steps: [
          'Track live running vs. all jobs inside Dashboard → Verify or Dashboard → Results.',
          'To stop an in-progress job safely, click Cancel and type CANCEL in the confirmation modal; remaining unprocessed emails stop cleanly.',
          'Once finished, export the full CSV or download only Valid (100) contacts ready for your email campaign.',
        ],
      },
    ],
  },
  {
    id: 'api-webhooks',
    title: 'API & Webhooks',
    badge: 'Developers',
    description:
      'Integrate real-time single lookups, batch JSON payloads, bulk CSV uploads, and HMAC-SHA256 webhooks.',
    articles: [
      {
        id: 'api-authentication',
        title: 'Creating & Using X-API-Key Credentials',
        readTime: '3 min read',
        summary: 'Generate scoped API keys inside your workspace to authenticate REST verification calls.',
        overview:
          'All programmatic endpoints use HTTPS and authenticate via the X-API-Key header against https://evapp.syfer25.com/api/v1.',
        steps: [
          'Open https://evapp.syfer25.com/dashboard/api-keys and click Create API Key with a descriptive label (e.g., Signup Form Prod).',
          'Copy the generated key once and store it in your backend environment variables—never expose API keys in client-side browser bundles.',
          'Send requests to /api/v1/verify/single, /api/v1/verify/batch, or /api/v1/verify/bulk with header X-API-Key.',
        ],
        codeExample: {
          label: 'Single Lookup Request (cURL)',
          code: `curl -X POST https://evapp.syfer25.com/api/v1/verify/single \\
  -H "X-API-Key: YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"email": "alex@acme-corp.com"}'`,
        },
      },
      {
        id: 'hmac-webhooks',
        title: 'Verifying HMAC-SHA256 Webhook Signatures',
        readTime: '4 min read',
        summary: 'Receive real-time event callbacks with SSRF-protected delivery and X-Syfer-Signature verification.',
        overview:
          'Instead of polling continuously for large bulk jobs, configure an outbound webhook endpoint to receive signed JSON notifications whenever verification completes.',
        steps: [
          'Open Settings → Integrations → Outbound Webhooks in the User Portal and register your HTTPS callback URL.',
          'Subscribe to single_verify.completed, bulk_job.completed, bulk_job.failed, or bulk_job.cancelled.',
          'In your webhook handler, compute an HMAC-SHA256 hex digest of the raw request body using your secret and compare with X-Syfer-Signature using constant-time comparison.',
        ],
        codeExample: {
          label: 'Node.js Signature Verification',
          code: `import crypto from "node:crypto";

export function verifySyferWebhook(rawBody, signatureHeader, secret) {
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  return crypto.timingSafeEqual(
    Buffer.from(signatureHeader),
    Buffer.from(expected)
  );
}`,
        },
        note: 'Webhook delivery endpoints undergo dial-time SSRF validation and include full delivery status logs and one-click secret rotation.',
      },
    ],
  },
  {
    id: 'integrations',
    title: 'CRM & ESP Integrations',
    badge: 'Sync & Automation',
    description:
      'Connect HubSpot, Brevo, Mailchimp, Klaviyo, ActiveCampaign, or Zapier/Make/n8n workflows.',
    articles: [
      {
        id: 'native-connectors',
        title: 'Connecting HubSpot, Brevo, Mailchimp, Klaviyo & ActiveCampaign',
        readTime: '3 min read',
        summary: 'Encrypted native connectors import contact lists into verification jobs and sync deliverability results back.',
        overview:
          'Keep your marketing lists continuously clean without exporting and re-importing CSV files manually.',
        steps: [
          'Open Settings → Integrations in the User Portal and choose HubSpot, Brevo, Mailchimp, Klaviyo, or ActiveCampaign.',
          'Enter your provider API key or Private App token (encrypted at rest using AES-256-GCM) and click Verify Connection.',
          'Select an audience or list, choose sync-back behavior (update_property or suppress_invalid), and start verification.',
        ],
      },
      {
        id: 'automation-tools',
        title: 'Using Zapier, Make, or n8n',
        readTime: '3 min read',
        summary: 'Trigger batch or single verifications from no-code automation platforms via standard REST.',
        overview:
          'Connect lead capture forms, spreadsheets, or internal CRMs to SYFER25 using standard HTTP modules in Zapier, Make, or n8n.',
        steps: [
          'Add an HTTP POST step targeting https://evapp.syfer25.com/api/v1/verify/batch (or /verify/single) with your X-API-Key header.',
          'For asynchronous jobs, poll GET https://evapp.syfer25.com/api/v1/user/jobs/:id or trigger downstream steps from an outbound webhook.',
        ],
        codeExample: {
          label: 'Batch JSON Payload',
          code: `POST https://evapp.syfer25.com/api/v1/verify/batch
Headers:
  X-API-Key: YOUR_API_KEY
  Content-Type: application/json

{
  "emails": [
    "alex@acme-corp.com",
    "billing@partner.io"
  ]
}`,
        },
      },
    ],
  },
  {
    id: 'billing-referrals',
    title: 'Billing, Credits & Referrals',
    badge: 'Account & Pricing',
    description:
      'Understand pay-as-you-go credits, non-expiring balances, invoices, and the 5-invite Referral Program.',
    articles: [
      {
        id: 'payg-credits',
        title: 'How Pay-As-You-Go & Subscription Credits Work',
        readTime: '3 min read',
        summary: 'Start with 100 free credits, buy 10K–2M packs that never expire, or save up to 30% with Subscriptions.',
        overview:
          'SYFER25 offers flexible Pay-As-You-Go credit packs (from 10,000 credits at $19 up to 2,000,000 credits at $749) as well as discounted Monthly (15% off), Quarterly (25% off), and Annual (30% off) subscriptions via https://evapp.syfer25.com/dashboard/buy-credits.',
        steps: [
          'New workspaces start with 100 free starter credits on signup—no credit card required.',
          'Use the interactive calculator on /pricing to choose Pay-As-You-Go (credits never expire) or Subscription billing (15%–30% savings), with live conversion across 160+ currencies.',
          'Unknown results are automatically refunded, duplicate CSV rows are stripped free, and auto-refill or low-credit alerts can be configured in Settings.',
        ],
      },
      {
        id: 'referral-program',
        title: 'Earning Bonus Credits via Referrals',
        readTime: '2 min read',
        summary: 'Invite up to 5 teams by email and earn bonus credits automatically when they activate a paid plan.',
        overview:
          'Share SYFER25 with partner teams or clients and unlock bonus verification credits automatically when they upgrade.',
        steps: [
          'Open Settings → Referrals inside the User Portal to see your remaining invite quota (up to 5 email invites per workspace).',
          'Enter your colleague’s email address and click SEND REFERRAL to send a unique /register?invite=... signup link.',
          'Track invite status (Pending → Registered → Rewarded); bonus credits unlock automatically once the invited team activates a paid plan.',
        ],
      },
    ],
  },
];

export function getCategoryById(categoryId: string): HelpCategory | undefined {
  return HELP_CATEGORIES.find((cat) => cat.id === categoryId);
}

export function getArticleByPath(
  categoryId: string,
  articleId: string
): { category: HelpCategory; article: HelpArticle } | undefined {
  const category = getCategoryById(categoryId);
  if (!category) return undefined;
  const article = category.articles.find((art) => art.id === articleId);
  if (!article) return undefined;
  return { category, article };
}

export function getAllArticleRefs(): {
  categoryId: string;
  categoryTitle: string;
  article: HelpArticle;
}[] {
  return HELP_CATEGORIES.flatMap((cat) =>
    cat.articles.map((article) => ({
      categoryId: cat.id,
      categoryTitle: cat.title,
      article,
    }))
  );
}
