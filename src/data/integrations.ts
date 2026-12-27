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
    summary: 'Pull your HubSpot contact lists straight into Syfer, verify them fast, and sync deliverability status back automatically.',
    capabilities: ['List & audience discovery', 'Bulk SMTP verification', 'Sync-back property updates'],
  },
  {
    name: 'Brevo',
    category: 'Native CRM / ESP',
    authType: 'API Key',
    summary: 'Clean your Brevo lists before every campaign so dead addresses never trigger bounce spikes.',
    capabilities: ['Contact list import', 'Automated job dispatch', 'Suppress invalid contacts'],
  },
  {
    name: 'Mailchimp',
    category: 'Native CRM / ESP',
    authType: 'API Key + Datacenter',
    summary: 'Keep your Mailchimp audiences fresh by filtering out throwaway signups and inactive mailboxes.',
    capabilities: ['Audience sync', 'Tagging & suppression', 'Batch verification jobs'],
  },
  {
    name: 'Klaviyo',
    category: 'Native CRM / ESP',
    authType: 'Private API Key',
    summary: 'Protect your e-commerce sender reputation and keep high-volume seasonal campaigns landing in the inbox.',
    capabilities: ['List & segment import', 'Invalid suppression', 'Real-time form API support'],
  },
  {
    name: 'ActiveCampaign',
    category: 'Native CRM / ESP',
    authType: 'API URL + Key',
    summary: 'Verify incoming automation leads and keep your CRM pipelines free of role accounts and burner emails.',
    capabilities: ['List discovery', 'Contact status sync-back', 'Scheduled list hygiene'],
  },
  {
    name: 'HMAC Webhooks & Zapier / n8n / Make',
    category: 'Automation & Webhooks',
    authType: 'X-API-Key + X-Syfer-Signature',
    summary: 'Get cryptographically signed callbacks in real time, or connect your favorite automation tools through our REST API.',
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
    description: 'Fires as soon as a single real-time check finishes.',
  },
  {
    event: 'bulk_job.completed',
    description: 'Fires when a bulk CSV or CRM sync job wraps up.',
  },
  {
    event: 'bulk_job.failed',
    description: 'Fires if a bulk verification job hits a fatal processing error.',
  },
  {
    event: 'bulk_job.cancelled',
    description: 'Fires when someone on your team cancels a running job.',
  },
];
