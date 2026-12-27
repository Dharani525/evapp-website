# SYFER25 Public Website & Help Center (`ev-core-frontend`)

Public-facing marketing site, interactive verification showcase, dynamic pay-as-you-go pricing calculator, and searchable Help Center for **SYFER25** (powered by **EV-Core v5.0**).

Built with **Astro 4 (`output: 'static'`)**, **Tailwind CSS (`darkMode: 'class'`)**, and selective **React 18 islands** so pages ship minimal JavaScript and compile to static HTML/CSS for instant delivery over Nginx or a CDN.

---

## Pages & Routes (`src/pages/`)

| Route | File | Purpose |
|---|---|---|
| `/` | `src/pages/index.astro` | Flagship landing page: live email verification preview, interactive workspace screens, 6-stage pipeline, deliverability charts, API code switcher, CRM/ESP integrations, dynamic pay-as-you-go calculator, Help Center quick links, and FAQs. |
| `/features` | `src/pages/features.astro` | Deep dive into the 6-stage IPv4 verification pipeline and honest `Valid (100)` / `Risky (50)` / `Invalid (0)` scoring policy. |
| `/integrations` | `src/pages/integrations.astro` | Native CRM/ESP connectors (HubSpot, Brevo, Mailchimp, Klaviyo, ActiveCampaign), Zapier/Make/n8n REST workflows, and HMAC-SHA256 webhooks. |
| `/api` | `src/pages/api.astro` | REST API quickstart (`X-API-Key`), Single/Batch/Bulk endpoints, sample JSON output, and `X-Syfer-Signature` webhook verification. |
| `/pricing` | `src/pages/pricing.astro` | Dynamic Pay-As-You-Go & Subscription (`1m -15%`, `3m -25%`, `12m -30%`) calculator (`DynamicPricingCalculator`), volume rate schedule (`10K`–`2M` credits), and billing FAQs. |
| `/help` | `src/pages/help.astro` | Help Center Hub with instant search across all categories and guides (`HelpDocsSearch`). |
| `/help/[category]` | `src/pages/help/[category].astro` | 6 dedicated category index pages (`getting-started`, `understanding-results`, `bulk-verification`, `api-webhooks`, `integrations`, `billing-referrals`). |
| `/help/[category]/[slug]` | `src/pages/help/[category]/[slug].astro` | 14 individual step-by-step Help Doc article pages with sidebar navigation, code/JSON examples, and previous/next pagination. |
| `/security` | `src/pages/security.astro` | Multi-tenant isolation, AES-256-GCM integration secrets, alphanumeric 2FA OTPs, IPv4 edge isolation, and GDPR compliance. |

---

## Interactive React Islands (`src/components/islands/`)

- `EmailVerifierDemo.tsx` — Instant syntax, domain typo, disposable shield, and Summary/JSON result preview.
- `DynamicPricingCalculator.tsx` — Interactive volume slider (`10K`–`2M` credits matching `026_revised_competitive_billing_plans.sql`), Pay-As-You-Go vs. Subscription (`15%`/`25%`/`30%` off) switcher, compact 4-row searchable currency selector (1 search bar row + max 3 visible currency rows, 160+ ISO 4217 currencies via live/fallback FX rates), `100` free starter credits & automatic `unknown` refund breakdown, synced across `/` and `/pricing`.
- `HelpDocsSearch.tsx` — Live full-text search and category filtering across all Knowledge Base guides.
- `ApiCodeSwitcher.tsx` — Endpoint (`Single`, `Batch JSON`, `Bulk CSV`) and language (`cURL`, `Python`, `Node.js`) switcher with copy-to-clipboard.
- `ThemeLangControls.tsx` & `MobileNav.tsx` — Sticky header Dark/Light theme toggle (`localStorage` key `syfer-theme`) and 5-language switcher (`EN`, `ES`, `FR`, `DE`, `HI`) backed by `src/data/i18n.ts`.
- `DeliverabilityCharts.tsx`, `InteractiveWorkspaceScreens.tsx`, `ListDeduplicatorTool.tsx` — Interactive product visuals on the homepage.

---

## Local Development & Build

### Prerequisites
- Node.js 20+
- npm 10+

### Commands
```bash
cd ev-core-frontend
npm install
npm run dev        # Starts local Astro dev server at http://localhost:4321
npm run check      # Runs TypeScript type-checking (tsc --noEmit)
npm run build      # Runs tsc --noEmit && astro build -> outputs static site to dist/
npm run preview    # Previews production dist/ build locally
```

---

## Production Domains & Guardrails

- **User Verification Portal**: `https://evapp.syfer25.com` (`/login`, `/register`, `/dashboard/verify`, `/dashboard/api-keys`)
- **Admin Dashboard**: `https://admin.syfer25.com`
- **Strict Policy**: Never hardcode or expose raw VPS IP addresses in frontend source files. All portal and API links target official HTTPS domains.
