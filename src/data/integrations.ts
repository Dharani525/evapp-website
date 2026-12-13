export interface IntegrationItem {
  name: string;
  category: 'Native CRM / ESP' | 'Automation & Webhooks';
  authType: string;
  summary: string;
  capabilities: string[];
}

export const INTEGRATIONS: IntegrationItem[] = [
  {
    name: 'HubSpot',
    category: 'Native CRM / ESP',
    authType: 'Private App Token',
    summary: 'Import contact lists directly into Syfer verification jobs and sync deliverability status back.',
    capabilities: ['List & audience discovery', 'Bulk SMTP verification', 'Sync-back property updates'],
  },
  {
    name: 'Brevo',
    category: 'Native CRM / ESP',
    authType: 'API Key',
    summary: 'Clean Brevo contact lists automatically before campaigns to prevent bounce-rate spikes.',
    capabilities: ['Contact list import', 'Automated job dispatch', 'Suppress invalid contacts'],
  },
  {
    name: 'Mailchimp',
    category: 'Native CRM / ESP',
    authType: 'API Key + Datacenter',
    summary: 'Connect Mailchimp audiences to filter out disposable signups and dead addresses.',
    capabilities: ['Audience sync', 'Tagging & suppression', 'Batch verification jobs'],
  },
  {
    name: 'Klaviyo',
    category: 'Native CRM / ESP',
    authType: 'Private API Key',
    summary: 'Keep e-commerce subscriber lists healthy and protect high-volume seasonal sends.',
    capabilities: ['List & segment import', 'Invalid suppression', 'Real-time form API support'],
  },
  {
    name: 'ActiveCampaign',
    category: 'Native CRM / ESP',
    authType: 'API URL + Key',
    summary: 'Verify automation leads and keep CRM pipelines free of role/burner clutter.',
    capabilities: ['List discovery', 'Contact status sync-back', 'Scheduled list hygiene'],
  },
  {
    name: 'HMAC Webhooks & Zapier / n8n / Make',
    category: 'Automation & Webhooks',
    authType: 'X-API-Key + X-Syfer-Signature',
    summary: 'Receive signed real-time callbacks or connect workflow tools via standard REST endpoints.',
    capabilities: [
      'HMAC-SHA256 signed payloads',
      'Delivery logs & secret rotation',
      'POST /api/v1/verify/batch support',
    ],
  },
];

export const WEBHOOK_EVENTS = [
  {
    event: 'single_verify.completed',
    description: 'Triggered when a single real-time verification completes.',
  },
  {
    event: 'bulk_job.completed',
    description: 'Triggered when a bulk CSV or CRM sync job finishes processing.',
  },
  {
    event: 'bulk_job.failed',
    description: 'Triggered if a bulk verification job encounters a fatal processing error.',
  },
  {
    event: 'bulk_job.cancelled',
    description: 'Triggered when a running job is cancelled by a workspace user.',
  },
];
