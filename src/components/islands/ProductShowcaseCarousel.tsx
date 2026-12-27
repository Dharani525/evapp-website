import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Pause,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react';

interface ShowcaseSlide {
  id: string;
  tabLabel: string;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  metricValue: string;
  metricLabel: string;
  secondaryMetric: string;
  highlights: string[];
  ctaLabel: string;
  ctaHref: string;
  icon: 'bulk' | 'edge' | 'crm' | 'security';
}

const SLIDES: ShowcaseSlide[] = [
  {
    id: 'bulk-hygiene',
    tabLabel: 'Bulk CSV Hygiene',
    eyebrow: '01 • Bulk List Cleaning',
    title: 'Upload messy CSVs. Export clean lists in minutes.',
    description:
      'Drop in your file and we strip out duplicates before you spend a single credit—then filter throwaway emails early and split your results into Valid (100), Risky (50), and Invalid (0) lists.',
    image: '/images/bulk-hygiene.jpg',
    imageAlt: 'Automated bulk CSV email list cleaning and deduplication SaaS visual',
    metricValue: '0 Credits',
    metricLabel: 'Charged for duplicate rows',
    secondaryMetric: 'Up to 1M rows / job',
    highlights: [
      'Free duplicate removal & international domain cleanup',
      'Watch live job progress and cancel safely anytime',
      'Download segmented CSVs with clear reason codes',
    ],
    ctaLabel: 'Explore Bulk Cleaning',
    ctaHref: '/features',
    icon: 'bulk',
  },
  {
    id: 'edge-fleet',
    tabLabel: 'IPv4 Edge Fleet',
    eyebrow: '02 • Clean IPv4 Infrastructure',
    title: 'Real IPv4 SMTP handshakes—without IPv6 blocklist noise.',
    description:
      'Our dedicated edge workers run genuine HELO, MAIL FROM, and RCPT TO checks strictly over IPv4, with smart greylisting retries that cut down false unknowns.',
    image: '/images/edge-fleet.jpg',
    imageAlt: 'Distributed IPv4 edge verification server fleet graphic',
    metricValue: '164ms',
    metricLabel: 'Median single-check latency',
    secondaryMetric: '100% IPv4 tcp4:25',
    highlights: [
      'Redis-backed batch dispatch across distributed edge nodes',
      'Valid domains without SPF records are never unfairly flagged',
      'Honest Risky (50) labels on catch-all mail servers',
    ],
    ctaLabel: 'See the 6-Stage Pipeline',
    ctaHref: '/features',
    icon: 'edge',
  },
  {
    id: 'crm-sync',
    tabLabel: 'CRM & ESP Sync',
    eyebrow: '03 • Native CRM & ESP Sync',
    title: 'Two-way list hygiene for HubSpot, Brevo, Mailchimp & Klaviyo.',
    description:
      'Stop exporting and re-importing spreadsheets by hand. Pull subscriber lists straight from your marketing tools, clean them with EV-Core v5.0, and suppress bad contacts automatically.',
    image: '/images/crm-sync.jpg',
    imageAlt: 'CRM and email service provider two-way sync SaaS illustration',
    metricValue: '5 Native',
    metricLabel: 'CRM & ESP connectors + Webhooks',
    secondaryMetric: 'Zero manual CSVs',
    highlights: [
      'Pick your audiences and lists right inside the Syfer portal',
      'Auto-suppress invalid contacts and sync deliverability tags',
      'Plug into Zapier, Make & n8n using our batch REST API',
    ],
    ctaLabel: 'Browse Integrations',
    ctaHref: '/integrations',
    icon: 'crm',
  },
  {
    id: 'api-telemetry',
    tabLabel: 'API & HMAC Security',
    eyebrow: '04 • Real-Time API & Security',
    title: 'Block bad signups at the gate with signed webhook updates.',
    description:
      'Catch burner domains and typos like gmial.com before they hit your database—backed by sub-200ms API responses, easy key rotation, and HMAC-SHA256 webhook logs.',
    image: '/images/telemetry-security.jpg',
    imageAlt: 'Real-time developer API telemetry and cryptographic security illustration',
    metricValue: 'HMAC-SHA256',
    metricLabel: 'Signed webhook callbacks',
    secondaryMetric: '2FA + Tenant Isolation',
    highlights: [
      'Single, Batch & Bulk CSV endpoints under /api/v1/verify/*',
      '6-character alphanumeric 2FA and role-based team controls',
      '418+ IANA timezones & 160+ ISO 4217 billing currencies',
    ],
    ctaLabel: 'Read API & Security Docs',
    ctaHref: '/api',
    icon: 'security',
  },
];

const INTERVAL_MS = 5500;

function SlideIcon({ type }: { type: ShowcaseSlide['icon'] }) {
  switch (type) {
    case 'bulk':
      return <FileSpreadsheet className="h-4 w-4" />;
    case 'edge':
      return <Server className="h-4 w-4" />;
    case 'crm':
      return <RefreshCw className="h-4 w-4" />;
    case 'security':
      return <ShieldCheck className="h-4 w-4" />;
  }
}

export default function ProductShowcaseCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (isPaused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion, activeIndex]);

  const goTo = (idx: number) => {
    setActiveIndex((idx + SLIDES.length) % SLIDES.length);
  };

  const slide = SLIDES[activeIndex];

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      {/* Adaptive Light/Dark Slide Selector Tabs */}
      <div className="mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {SLIDES.map((item, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(idx)}
              className={`group relative overflow-hidden rounded-xl border px-4 py-3 text-left transition-all ${
                isActive
                  ? 'border-brand-500 bg-white shadow-panel dark:border-brand-400/70 dark:bg-[#0c1426]'
                  : 'border-slate-300/90 bg-white/75 hover:border-slate-400 hover:bg-white dark:border-slate-700 dark:bg-[#0c1426]/65 dark:hover:border-slate-600 dark:hover:bg-[#0c1426]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                    isActive
                      ? 'bg-brand-600 text-white dark:bg-brand-500'
                      : 'bg-slate-100 text-slate-600 group-hover:bg-brand-50 group-hover:text-brand-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-brand-950 dark:group-hover:text-brand-300'
                  }`}
                >
                  <SlideIcon type={item.icon} />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {item.tabLabel}
                  </div>
                  <div className="truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {item.secondaryMetric}
                  </div>
                </div>
              </div>

              {isActive && !isPaused && !reducedMotion && (
                <span
                  key={`prog-${activeIndex}`}
                  className="carousel-progress-bar absolute bottom-0 left-0 h-0.5 w-full bg-gradient-to-r from-brand-600 to-sky-400"
                />
              )}
              {isActive && (isPaused || reducedMotion) && (
                <span className="absolute bottom-0 left-0 h-0.5 w-full bg-brand-600 dark:bg-brand-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Adaptive Light/Dark SaaS Showcase Card */}
      <div className="corp-card overflow-hidden rounded-2xl">
        {/* Clean App Window Bar */}
        <div className="flex items-center justify-between border-b border-slate-300/80 bg-slate-50/90 px-4 py-2.5 dark:border-slate-700 dark:bg-[#091120]">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>
          <div className="rounded-md border border-slate-300 bg-white px-3 py-0.5 font-mono text-[11px] text-slate-500 dark:border-slate-700 dark:bg-[#0c1426] dark:text-slate-400">
            evapp.syfer25.com — {slide.tabLabel}
          </div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            LIVE
          </div>
        </div>

        <div className="grid items-stretch lg:grid-cols-12">
          {/* Left Visual Image Panel */}
          <div className="relative overflow-hidden bg-slate-900 p-3 sm:p-4 lg:col-span-7 lg:bg-slate-100/70 dark:lg:bg-[#070d1b]">
            <div className="relative h-full overflow-hidden rounded-xl border border-slate-300/40 bg-[#060b16] shadow-sm dark:border-slate-700">
              <img
                key={slide.image}
                src={slide.image}
                alt={slide.imageAlt}
                className="h-64 w-full object-cover transition duration-500 sm:h-80 lg:h-[388px]"
                loading="lazy"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/15 to-transparent" />

              {/* Floating SaaS Benchmark Callout */}
              <div className="absolute bottom-3.5 left-3.5 right-3.5 flex flex-wrap items-end justify-between gap-3">
                <div className="rounded-xl border border-white/15 bg-slate-950/80 px-4 py-2.5 backdrop-blur-md">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                    EV-Core Benchmark
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="font-display text-xl font-bold text-white sm:text-2xl">
                      {slide.metricValue}
                    </span>
                    <span className="text-xs text-slate-300">{slide.metricLabel}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Content Panel */}
          <div className="flex flex-col justify-between bg-white p-6 sm:p-8 lg:col-span-5 dark:bg-[#0c1426]">
            <div>
              <span className="inline-flex rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-brand-700 dark:border-brand-500/35 dark:bg-brand-500/10 dark:text-brand-300">
                {slide.eyebrow}
              </span>

              <h3 className="mt-4 font-display text-2xl font-bold leading-snug text-slate-900 dark:text-white">
                {slide.title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {slide.description}
              </p>

              <ul className="mt-5 space-y-2.5 border-t border-slate-200 pt-4 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300">
                {slide.highlights.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600 dark:bg-sky-400" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Footer Controls */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-slate-700">
              <a
                href={slide.ctaHref}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400"
              >
                {slide.ctaLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </a>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? 'Resume auto carousel' : 'Pause auto carousel'}
                  title={isPaused ? 'Resume auto-play' : 'Pause auto-play'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-600 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => goTo(activeIndex - 1)}
                  aria-label="Previous slide"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-600 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(activeIndex + 1)}
                  aria-label="Next slide"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-600 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Dot Indicators */}
      <div className="mt-5 flex items-center justify-center gap-2">
        {SLIDES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => goTo(idx)}
            aria-label={`Go to slide ${idx + 1}: ${s.tabLabel}`}
            className={`h-2 rounded-full transition-all ${
              idx === activeIndex
                ? 'w-8 bg-brand-600 dark:bg-brand-400'
                : 'w-2 bg-slate-300 hover:bg-slate-400 dark:bg-slate-700 dark:hover:bg-slate-600'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
