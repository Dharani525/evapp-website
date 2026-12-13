import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { TRANSLATIONS, type LangCode } from '@/data/i18n';

interface NavLink {
  label: string;
  href: string;
}

interface MobileNavProps {
  links: NavLink[];
  currentPath: string;
  loginUrl: string;
  registerUrl: string;
}

const KEY_MAP: Record<string, string> = {
  '/features': 'nav.features',
  '/integrations': 'nav.integrations',
  '/api': 'nav.api',
  '/pricing': 'nav.pricing',
  '/security': 'nav.security',
};

export default function MobileNav({
  links,
  currentPath,
  loginUrl,
  registerUrl,
}: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<LangCode>('en');

  useEffect(() => {
    const storedLang = localStorage.getItem('syfer-lang') as LangCode | null;
    if (storedLang && TRANSLATIONS[storedLang]) setLang(storedLang);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onLang = (e: Event) => {
      const next = (e as CustomEvent<LangCode>).detail;
      if (next && TRANSLATIONS[next]) setLang(next);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('syfer:lang', onLang);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('syfer:lang', onLang);
    };
  }, []);

  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0d1b2e] dark:text-slate-200 dark:hover:bg-[#13253e]"
      >
        {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>

      {open && (
        <div className="fixed inset-x-4 top-16 z-50 rounded-xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-[#0d1b2e]">
          <nav className="flex flex-col space-y-1">
            {links.map((link) => {
              const active = currentPath === link.href;
              const label = dict[KEY_MAP[link.href]] || link.label;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-[#152842]'
                  }`}
                >
                  {label}
                </a>
              );
            })}
          </nav>

          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <a
              href={loginUrl}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#152842]"
            >
              {dict['nav.signin']}
            </a>
            <a
              href={registerUrl}
              className="inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              {dict['nav.start']}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
