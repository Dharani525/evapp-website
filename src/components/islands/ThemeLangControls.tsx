import { useEffect, useRef, useState } from 'react';
import { Globe, Moon, Sun, ChevronDown, Check } from 'lucide-react';
import { LANGUAGES, TRANSLATIONS, type LangCode } from '@/data/i18n';

export function applyLanguageToDom(lang: LangCode) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  document.documentElement.lang = lang;
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key && dict[key]) {
      el.textContent = dict[key];
    }
  });
}

export default function ThemeLangControls() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [lang, setLang] = useState<LangCode>('en');
  const [langOpen, setLangOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'dark' : 'light');

    const storedLang = localStorage.getItem('syfer-lang') as LangCode | null;
    if (storedLang && TRANSLATIONS[storedLang]) {
      setLang(storedLang);
    }

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangOpen(false);
    };
    const handleExternalLang = (e: Event) => {
      const next = (e as CustomEvent<LangCode>).detail;
      if (next && TRANSLATIONS[next]) setLang(next);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    window.addEventListener('syfer:lang', handleExternalLang);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('syfer:lang', handleExternalLang);
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    localStorage.setItem('syfer-theme', next);
  };

  const selectLanguage = (code: LangCode) => {
    setLang(code);
    setLangOpen(false);
    localStorage.setItem('syfer-lang', code);
    applyLanguageToDom(code);
    window.dispatchEvent(new CustomEvent('syfer:lang', { detail: code }));
  };

  const currentLang = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  return (
    <div className="flex items-center gap-1.5">
      {/* Language Selector */}
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setLangOpen((prev) => !prev)}
          aria-expanded={langOpen}
          aria-label="Change language"
          className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0d1b2e] dark:text-slate-200 dark:hover:bg-[#13253e]"
        >
          <Globe className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
          <span>{currentLang.native}</span>
          <ChevronDown className="h-3 w-3 text-slate-400" />
        </button>

        {langOpen && (
          <div className="absolute right-0 z-50 mt-2 w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-[#0d1b2e]">
            {LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => selectLanguage(item.code)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                  lang === item.code
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300'
                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-[#152842]'
                }`}
              >
                <span>{item.label}</span>
                <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                  {item.native}
                  {lang === item.code && <Check className="h-3 w-3 text-brand-600 dark:text-brand-400" />}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Dark / Light Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0d1b2e] dark:text-amber-300 dark:hover:bg-[#13253e]"
      >
        {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5 text-brand-700" />}
      </button>
    </div>
  );
}
