import { useMemo, useState } from 'react';
import { ArrowUpRight, BarChart2, TrendingUp } from 'lucide-react';

type TimeRange = '7d' | '30d' | '90d';
type ChartTab = 'trend' | 'volume';

interface DataPoint {
  label: string;
  inbox: number;
  bounce: number;
  validK: number;
  riskyK: number;
  blockedK: number;
}

const DATA_BY_RANGE: Record<
  TimeRange,
  {
    headlineRate: string;
    rateDelta: string;
    headlineVol: string;
    volDelta: string;
    points: DataPoint[];
  }
> = {
  '7d': {
    headlineRate: '99.5%',
    rateDelta: '+10.1% inbox lift',
    headlineVol: '371.0k',
    volDelta: '31.5k threats blocked',
    points: [
      { label: 'Mon', inbox: 89.4, bounce: 6.4, validK: 31, riskyK: 5, blockedK: 4 },
      { label: 'Tue', inbox: 92.6, bounce: 4.1, validK: 38, riskyK: 6, blockedK: 5 },
      { label: 'Wed', inbox: 95.8, bounce: 2.3, validK: 47, riskyK: 7, blockedK: 6 },
      { label: 'Thu', inbox: 97.6, bounce: 1.1, validK: 56, riskyK: 8, blockedK: 6 },
      { label: 'Fri', inbox: 98.7, bounce: 0.5, validK: 64, riskyK: 9, blockedK: 7 },
      { label: 'Sat', inbox: 99.2, bounce: 0.3, validK: 44, riskyK: 6, blockedK: 4 },
      { label: 'Sun', inbox: 99.5, bounce: 0.2, validK: 58, riskyK: 8, blockedK: 5 },
    ],
  },
  '30d': {
    headlineRate: '99.3%',
    rateDelta: '+13.1% inbox lift',
    headlineVol: '938.0k',
    volDelta: '97.0k threats blocked',
    points: [
      { label: 'Week 1', inbox: 86.2, bounce: 8.4, validK: 108, riskyK: 18, blockedK: 15 },
      { label: 'Week 2', inbox: 91.4, bounce: 5.1, validK: 138, riskyK: 22, blockedK: 18 },
      { label: 'Week 3', inbox: 95.8, bounce: 2.2, validK: 172, riskyK: 25, blockedK: 20 },
      { label: 'Week 4', inbox: 98.4, bounce: 0.8, validK: 204, riskyK: 29, blockedK: 21 },
      { label: 'Current', inbox: 99.3, bounce: 0.2, validK: 236, riskyK: 31, blockedK: 23 },
    ],
  },
  '90d': {
    headlineRate: '99.5%',
    rateDelta: '+14.7% inbox lift',
    headlineVol: '3.73M',
    volDelta: '371k threats blocked',
    points: [
      { label: 'Jan', inbox: 84.8, bounce: 9.6, validK: 310, riskyK: 52, blockedK: 42 },
      { label: 'Feb', inbox: 90.5, bounce: 5.4, validK: 390, riskyK: 64, blockedK: 49 },
      { label: 'Mar', inbox: 95.6, bounce: 2.1, validK: 510, riskyK: 78, blockedK: 58 },
      { label: 'Apr', inbox: 98.1, bounce: 0.9, validK: 630, riskyK: 88, blockedK: 66 },
      { label: 'May', inbox: 99.0, bounce: 0.4, validK: 740, riskyK: 95, blockedK: 74 },
      { label: 'Jun', inbox: 99.5, bounce: 0.2, validK: 860, riskyK: 104, blockedK: 82 },
    ],
  },
};

interface BreakdownTier {
  id: 'valid' | 'risky' | 'invalid';
  label: string;
  score: string;
  pct: number;
  count: string;
  color: string;
  dotClass: string;
  barClass: string;
  desc: string;
}

const BREAKDOWN: BreakdownTier[] = [
  {
    id: 'valid',
    label: 'Valid',
    score: '100',
    pct: 78,
    count: '7,800',
    color: '#10b981',
    dotClass: 'bg-emerald-500',
    barClass: 'bg-emerald-500',
    desc: 'Confirmed IPv4 RCPT TO 250 OK',
  },
  {
    id: 'risky',
    label: 'Catch-All',
    score: '50',
    pct: 14,
    count: '1,400',
    color: '#38bdf8',
    dotClass: 'bg-sky-400',
    barClass: 'bg-sky-400',
    desc: 'Honest catch-all & role mailboxes',
  },
  {
    id: 'invalid',
    label: 'Blocked',
    score: '0',
    pct: 8,
    count: '800',
    color: '#f43f5e',
    dotClass: 'bg-rose-500',
    barClass: 'bg-rose-500',
    desc: 'Disposable, typo & dead MX',
  },
];

function buildSmoothCurve(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX.toFixed(2)} ${p0.y.toFixed(2)}, ${midX.toFixed(2)} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return d;
}

export default function DeliverabilityCharts() {
  const [range, setRange] = useState<TimeRange>('7d');
  const [tab, setTab] = useState<ChartTab>('trend');
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [activeTier, setActiveTier] = useState<BreakdownTier['id']>('valid');

  const dataset = DATA_BY_RANGE[range];
  const points = dataset.points;
  const focusedIdx = activeIdx !== null && activeIdx < points.length ? activeIdx : points.length - 1;
  const focusedPt = points[focusedIdx];

  // Smooth SVG spline inside a normalized 1000x220 plot area (no SVG text distortion!)
  const spline = useMemo(() => {
    const W = 1000;
    const H = 220;
    const minVal = 82;
    const maxVal = 100;

    const coords = points.map((pt, i) => {
      const x = points.length === 1 ? W / 2 : (i / (points.length - 1)) * W;
      const clamped = Math.max(minVal, Math.min(maxVal, pt.inbox));
      const y = 14 + ((maxVal - clamped) / (maxVal - minVal)) * (H - 28);
      return { x, y, xPct: (x / W) * 100, yPct: (y / H) * 100 };
    });

    const line = buildSmoothCurve(coords);
    const area = `${line} L ${coords[coords.length - 1].x.toFixed(2)} ${H} L ${coords[0].x.toFixed(2)} ${H} Z`;
    return { W, H, coords, line, area };
  }, [points]);

  const maxTotalVol = useMemo(
    () => Math.max(...points.map((p) => p.validK + p.riskyK + p.blockedK)) * 1.12,
    [points]
  );

  // Donut ring geometry
  const ringData = useMemo(() => {
    const r = 52;
    const circumference = 2 * Math.PI * r;
    const gap = 5;
    let offset = 0;
    return BREAKDOWN.map((tier) => {
      const segLen = (tier.pct / 100) * circumference;
      const visibleLen = Math.max(0, segLen - gap);
      const item = {
        ...tier,
        r,
        circumference,
        dashArray: `${visibleLen} ${circumference - visibleLen}`,
        dashOffset: -offset,
      };
      offset += segLen;
      return item;
    });
  }, []);

  const selectedTier = BREAKDOWN.find((t) => t.id === activeTier) || BREAKDOWN[0];

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left Graph Card (8 cols) */}
      <div className="corp-card flex flex-col justify-between rounded-2xl p-5 sm:p-6 lg:col-span-8">
        {/* Clean KPI + Controls Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {tab === 'trend' ? 'Inbox Placement Rate' : 'Verified Email Volume'}
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
              <span className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {tab === 'trend' ? dataset.headlineRate : dataset.headlineVol}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ArrowUpRight className="h-3.5 w-3.5" />
                {tab === 'trend' ? dataset.rateDelta : dataset.volDelta}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#070d1b]">
              <button
                type="button"
                onClick={() => {
                  setTab('trend');
                  setActiveIdx(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  tab === 'trend'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-brand-600 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                Deliverability
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('volume');
                  setActiveIdx(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  tab === 'volume'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-brand-600 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <BarChart2 className="h-3.5 w-3.5" />
                Volume
              </button>
            </div>

            {/* Range Switcher */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#070d1b]">
              {(['7d', '30d', '90d'] as TimeRange[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRange(r);
                    setActiveIdx(null);
                  }}
                  className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition ${
                    range === r
                      ? 'bg-brand-600 text-white shadow-sm dark:bg-brand-500'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Plot Area with Crisp HTML Axes + Floating Tooltip */}
        <div className="mt-6">
          {tab === 'trend' ? (
            <div>
              <div className="flex gap-3">
                {/* Crisp HTML Y-Axis */}
                <div className="flex h-56 flex-col justify-between py-1 text-right font-mono text-[11px] text-slate-400">
                  <span>100%</span>
                  <span>94%</span>
                  <span>88%</span>
                  <span>82%</span>
                </div>

                {/* Graph Canvas */}
                <div
                  className="relative h-56 flex-1"
                  onMouseLeave={() => setActiveIdx(null)}
                >
                  {/* Horizontal Gridlines */}
                  <div className="pointer-events-none absolute inset-0 flex flex-col justify-between py-2">
                    {[0, 1, 2, 3].map((row) => (
                      <div
                        key={row}
                        className="w-full border-b border-dashed border-slate-200/90 dark:border-slate-800"
                      />
                    ))}
                  </div>

                  {/* Smooth Area Curve */}
                  <svg
                    viewBox={`0 0 ${spline.W} ${spline.H}`}
                    preserveAspectRatio="none"
                    className="h-full w-full overflow-visible"
                    role="img"
                    aria-label="Inbox placement area graph"
                  >
                    <defs>
                      <linearGradient id="cleanAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563eb" stopOpacity="0.24" />
                        <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path d={spline.area} fill="url(#cleanAreaFill)" />
                    <path
                      d={spline.line}
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="3"
                      vectorEffect="non-scaling-stroke"
                      strokeLinecap="round"
                    />
                  </svg>

                  {/* Vertical Guide + Crisp HTML Dot Markers (never stretched!) */}
                  {spline.coords[focusedIdx] && (
                    <div
                      className="pointer-events-none absolute bottom-0 top-0 w-px bg-brand-500/35 transition-all duration-150"
                      style={{ left: `${spline.coords[focusedIdx].xPct}%` }}
                    />
                  )}

                  {spline.coords.map((c, idx) => {
                    const isFocused = idx === focusedIdx;
                    return (
                      <button
                        key={points[idx].label}
                        type="button"
                        onMouseEnter={() => setActiveIdx(idx)}
                        onFocus={() => setActiveIdx(idx)}
                        aria-label={`${points[idx].label}: ${points[idx].inbox}% inbox`}
                        className="group absolute inset-y-0 -translate-x-1/2 focus:outline-none"
                        style={{ left: `${c.xPct}%`, width: `${Math.max(10, 80 / points.length)}%` }}
                      >
                        <span
                          className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm transition-all dark:border-[#0c1426] ${
                            isFocused
                              ? 'h-3.5 w-3.5 bg-brand-600 ring-4 ring-brand-500/20 dark:bg-brand-400'
                              : 'h-2.5 w-2.5 bg-brand-500/80 group-hover:scale-125'
                          }`}
                          style={{ top: `${c.yPct}%` }}
                        />
                      </button>
                    );
                  })}

                  {/* Floating Glass Tooltip Card */}
                  {spline.coords[focusedIdx] && (
                    <div
                      className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2 shadow-panel backdrop-blur-md transition-all duration-150 dark:border-slate-700 dark:bg-[#091120]/95"
                      style={{
                        left: `${Math.min(84, Math.max(16, spline.coords[focusedIdx].xPct))}%`,
                      }}
                    >
                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {focusedPt.label}
                        </span>
                        <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                          {focusedPt.inbox}%
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {focusedPt.bounce}% bounce
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Crisp HTML X-Axis */}
              <div className="mt-2.5 flex justify-between pl-11 font-mono text-[11px] text-slate-400">
                {points.map((pt, idx) => (
                  <span
                    key={pt.label}
                    className={
                      idx === focusedIdx ? 'font-bold text-brand-600 dark:text-brand-400' : ''
                    }
                  >
                    {pt.label}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            /* Clean Stacked Rounded Bar Graph (Volume Mode) */
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-4 font-medium text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-brand-600 dark:bg-brand-500" />
                    Valid
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
                    Catch-All
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                    Blocked
                  </span>
                </div>
                <div className="font-mono text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-white">{focusedPt.label}:</span>{' '}
                  {focusedPt.validK}k valid · {focusedPt.riskyK}k risky · {focusedPt.blockedK}k blocked
                </div>
              </div>

              <div className="relative flex h-56 items-end gap-2.5 border-b border-slate-200 pb-1 pt-4 dark:border-slate-800 sm:gap-4">
                {/* Subtle Dashed Gridlines */}
                <div className="pointer-events-none absolute inset-x-0 bottom-1 top-4 flex flex-col justify-between">
                  {[0, 1, 2, 3].map((r) => (
                    <div
                      key={r}
                      className="w-full border-t border-dashed border-slate-200/80 dark:border-slate-800/80"
                    />
                  ))}
                </div>

                {points.map((pt, idx) => {
                  const total = pt.validK + pt.riskyK + pt.blockedK;
                  const totalPct = (total / maxTotalVol) * 100;
                  const validShare = (pt.validK / total) * 100;
                  const riskyShare = (pt.riskyK / total) * 100;
                  const blockedShare = (pt.blockedK / total) * 100;
                  const isFocused = idx === focusedIdx;

                  return (
                    <button
                      key={pt.label}
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => setActiveIdx(idx)}
                      className={`relative z-10 flex h-full flex-1 flex-col items-center justify-end rounded-xl px-1.5 py-1 transition ${
                        isFocused
                          ? 'bg-slate-100/80 dark:bg-slate-800/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/20'
                      }`}
                    >
                      <div
                        className="flex w-full max-w-[44px] flex-col-reverse gap-0.5 overflow-hidden rounded-lg transition-all duration-300"
                        style={{ height: `${Math.max(12, totalPct)}%` }}
                      >
                        <div
                          className="w-full rounded-b-md bg-brand-600 dark:bg-brand-500"
                          style={{ height: `${validShare}%` }}
                        />
                        <div
                          className="w-full bg-sky-400"
                          style={{ height: `${riskyShare}%` }}
                        />
                        <div
                          className="w-full rounded-t-md bg-rose-500"
                          style={{ height: `${blockedShare}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 flex justify-between px-2 font-mono text-[11px] text-slate-400">
                {points.map((pt, idx) => (
                  <span
                    key={pt.label}
                    className={`flex-1 text-center ${
                      idx === focusedIdx ? 'font-bold text-brand-600 dark:text-brand-400' : ''
                    }`}
                  >
                    {pt.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Graph Card: Interactive Donut Ring + Proportion Bars (4 cols) */}
      <div className="corp-card flex flex-col justify-between rounded-2xl p-5 sm:p-6 lg:col-span-4">
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                List Hygiene Split
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                10,000 contacts analyzed
              </p>
            </div>
            <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
              100 / 50 / 0
            </span>
          </div>

          {/* Centered Radial Ring Graph */}
          <div className="relative mx-auto my-5 h-40 w-40">
            <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90" role="img" aria-label="List hygiene radial breakdown graph">
              <circle
                cx="66"
                cy="66"
                r="52"
                fill="transparent"
                className="stroke-slate-100 dark:stroke-slate-800/80"
                strokeWidth="12"
              />
              {ringData.map((seg) => {
                const isSelected = seg.id === activeTier;
                return (
                  <circle
                    key={seg.id}
                    cx="66"
                    cy="66"
                    r={seg.r}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth={isSelected ? 14 : 11}
                    strokeLinecap="round"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    opacity={isSelected ? 1 : 0.45}
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setActiveTier(seg.id)}
                    onClick={() => setActiveTier(seg.id)}
                  />
                );
              })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {selectedTier.pct}%
              </span>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {selectedTier.label} ({selectedTier.score})
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Proportion Rows */}
        <div className="space-y-2.5">
          {BREAKDOWN.map((tier) => {
            const isSelected = tier.id === activeTier;
            return (
              <button
                key={tier.id}
                type="button"
                onMouseEnter={() => setActiveTier(tier.id)}
                onClick={() => setActiveTier(tier.id)}
                className={`w-full rounded-xl border p-2.5 text-left transition ${
                  isSelected
                    ? 'border-brand-300 bg-brand-50/50 dark:border-brand-500/50 dark:bg-brand-950/30'
                    : 'border-slate-200/80 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-[#111c36]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                    <span className={`h-2.5 w-2.5 rounded-full ${tier.dotClass}`} />
                    {tier.label}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {tier.count} ({tier.pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${tier.barClass}`}
                    style={{ width: `${tier.pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
