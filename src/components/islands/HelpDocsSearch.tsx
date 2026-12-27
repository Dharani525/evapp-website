import { useMemo, useState } from 'react';
import { Search, ChevronRight, BookOpen, ExternalLink, ArrowRight } from 'lucide-react';
import { HELP_CATEGORIES, getAllArticleRefs } from '@/data/helpDocs';

export default function HelpDocsSearch({ portalUrl }: { portalUrl: string }) {
  const [query, setQuery] = useState('');

  const allRefs = useMemo(() => getAllArticleRefs(), []);

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allRefs.filter(
      ({ categoryTitle, article }) =>
        article.title.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q) ||
        article.overview.toLowerCase().includes(q) ||
        categoryTitle.toLowerCase().includes(q) ||
        article.steps.some((s) => s.toLowerCase().includes(q)) ||
        (article.note && article.note.toLowerCase().includes(q))
    );
  }, [query, allRefs]);

  const hasQuery = query.trim().length > 0;

  return (
    <div className="space-y-10">
      {/* Search Bar */}
      <div className="corp-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search help articles (e.g. catch-all, CSV, X-API-Key, HubSpot, referral)..."
              aria-label="Search help documentation"
              className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 dark:border-slate-700 dark:bg-[#07111f] dark:text-white dark:placeholder-slate-500"
            />
          </div>
          <a
            href={`${portalUrl}/dashboard/verify`}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400"
          >
            Open Portal
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Instant Search Results */}
        {hasQuery && (
          <div className="mt-5 border-t border-slate-200 pt-5 dark:border-slate-800">
            {searchMatches.length === 0 ? (
              <div className="py-6 text-center">
                <BookOpen className="mx-auto h-7 w-7 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                  No articles matched "{query}"
                </p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="mt-3 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#13253e]"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {searchMatches.length} matching {searchMatches.length === 1 ? 'article' : 'articles'}
                </div>
                {searchMatches.map(({ categoryId, categoryTitle, article }) => (
                  <a
                    key={`${categoryId}-${article.id}`}
                    href={`/help/${categoryId}/${article.id}`}
                    className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 transition hover:border-brand-500 hover:bg-white dark:border-slate-800 dark:bg-[#07111f] dark:hover:border-brand-400 dark:hover:bg-[#0d1b2e]"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-brand-700 dark:text-brand-400">
                        <span>{categoryTitle}</span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500 dark:text-slate-400">{article.readTime}</span>
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                        {article.title}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        {article.summary}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Category Pages Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {HELP_CATEGORIES.map((cat) => (
          <div key={cat.id} className="corp-card flex flex-col justify-between rounded-2xl p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                  {cat.badge}
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {cat.articles.length} articles
                </span>
              </div>

              <a href={`/help/${cat.id}`} className="group mt-3 block">
                <h2 className="font-display text-lg font-bold text-slate-900 group-hover:text-brand-700 dark:text-white dark:group-hover:text-brand-300">
                  {cat.title}
                </h2>
              </a>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {cat.description}
              </p>

              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                {cat.articles.map((art) => (
                  <li key={art.id}>
                    <a
                      href={`/help/${cat.id}/${art.id}`}
                      className="group flex items-center justify-between gap-2 text-xs font-medium text-slate-700 transition hover:text-brand-700 dark:text-slate-300 dark:hover:text-brand-300"
                    >
                      <span className="truncate">{art.title}</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <a
              href={`/help/${cat.id}`}
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-400"
            >
              View all in {cat.title}
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
