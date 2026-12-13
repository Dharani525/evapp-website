export interface PricingPlan {
  id: string;
  name: string;
  usdPrice: number;
  credits: number;
  creditsLabel: string;
  description: string;
  popular?: boolean;
  features: string[];
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    usdPrice: 29,
    credits: 5000,
    creditsLabel: '5,000 Credits',
    description: 'Ideal for growing products, newsletters, and real-time signup protection.',
    features: [
      'Full 6-stage IPv4 SMTP verification',
      'Single, Batch & Bulk CSV endpoints',
      'Free duplicate removal on CSV uploads',
      'Disposable & alias-farming protection',
      'All native CRM/ESP integrations & webhooks',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    usdPrice: 99,
    credits: 25000,
    creditsLabel: '25,000 Credits',
    popular: true,
    description: 'Built for SaaS teams, revenue ops, and regular outbound campaign hygiene.',
    features: [
      'Everything in Starter',
      'Lower cost per verification ($0.00396/email)',
      'Multi-user workspace team invites',
      '418+ IANA timezones & 160+ currency reporting',
      'Priority Redis worker queue dispatch',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    usdPrice: 299,
    credits: 100000,
    creditsLabel: '100,000 Credits',
    description: 'High-volume list cleaning and continuous pipeline verification at scale.',
    features: [
      'Everything in Pro',
      'Best unit rate ($0.00299/email)',
      'Dedicated high-throughput bulk processing',
      'HMAC-SHA256 webhook delivery logs & rotation',
      'GDPR erasure & multi-tenant audit controls',
    ],
  },
];

export const PRICING_FAQS = [
  {
    q: 'Are all verification features included on every plan?',
    a: 'Yes. Starter, Pro, and Enterprise plans include the complete 6-stage verification pipeline, REST API access, bulk CSV uploads, native CRM/ESP integrations, and outbound webhooks.',
  },
  {
    q: 'Do duplicate emails in CSV uploads consume extra credits?',
    a: 'No. Duplicate rows are stripped automatically before verification dispatch so you only verify unique addresses.',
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
