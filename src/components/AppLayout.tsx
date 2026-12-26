import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  FlaskConical,
  Grid3X3,
  GraduationCap,
  Moon,
  Sun,
  WifiOff,
} from 'lucide-react';
import { setAppLanguage } from '../i18n';
import { cn, normalizeLang } from '../lib/utils';

export const AppLayout: React.FC = () => {
  const { t, i18n } = useTranslation();
  const currentLang = normalizeLang(i18n.language);

  const [dark, setDark] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('chem-lab-theme', dark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [dark]);

  const navItems = [
    { to: '/chemops', label: t('nav.chemops'), icon: Building2, end: false },
    { to: '/', label: t('nav.catalog'), icon: BookOpen, end: true },
    { to: '/lab', label: t('nav.lab'), icon: FlaskConical, end: false },
    { to: '/matrix', label: t('nav.matrix'), icon: Grid3X3, end: false },
    { to: '/training', label: t('nav.training'), icon: GraduationCap, end: false },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* MANDATORY TOP DISCLAIMER BANNER */}
      <div
        role="region"
        aria-label={t('disclaimerLabel')}
        className="bg-amber-100/95 dark:bg-amber-950/90 border-b border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100 px-4 py-2 text-xs sm:text-sm"
      >
        <div className="max-w-7xl mx-auto flex items-start sm:items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
          <p className="leading-snug">
            <strong className="font-semibold mr-1.5 uppercase tracking-wide">
              [{t('disclaimerLabel')}]
            </strong>
            {t('mandatoryDisclaimer')}
          </p>
        </div>
      </div>

      {/* MAIN NAVIGATION */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 py-2.5 space-y-2 lg:space-y-0">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-2.5 group min-w-0">
              <div className="w-9 h-9 rounded-lg bg-slate-900 dark:bg-sky-500/20 border border-slate-700 dark:border-sky-500/40 flex items-center justify-center text-sky-400 shrink-0">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm sm:text-base tracking-tight text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors truncate">
                  {t('appName')}
                </div>
                <div className="hidden 2xl:block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {t('appTagline')}
                </div>
              </div>
            </Link>

            {/* Desktop inline nav */}
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs xl:text-sm font-medium whitespace-nowrap transition-colors',
                      isActive
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    )
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <span
                title={t('offlineReady')}
                className="hidden xl:inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
              >
                <WifiOff className="w-3 h-3" />
                {t('offlineReady')}
              </span>

              {/* Language Switcher */}
              <div
                role="group"
                aria-label="Language switcher"
                className="inline-flex rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5"
              >
                {(
                  [
                    { code: 'vi', label: 'VI' },
                    { code: 'en', label: 'EN' },
                    { code: 'zh', label: '中文' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setAppLanguage(item.code)}
                    className={cn(
                      'px-2 py-1 text-xs font-semibold rounded transition-colors cursor-pointer',
                      currentLang === item.code
                        ? 'bg-white dark:bg-slate-950 text-sky-700 dark:text-sky-400 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={() => setDark((d) => !d)}
                aria-label={t('theme.toggle')}
                title={t('theme.toggle')}
                className="p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Mobile / Tablet wrapped nav (no horizontal scrollbar) */}
          <nav className="flex lg:hidden flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 bg-slate-100/70 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-800'
                  )
                }
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* PAGE CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>

      {/* MANDATORY FOOTER DISCLAIMER */}
      <footer className="mt-12 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 py-6 space-y-3">
          <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 flex items-start gap-2.5 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p>
              <strong className="font-semibold mr-1.5">[{t('disclaimerLabel')}]</strong>
              {t('mandatoryDisclaimer')}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div>
              <strong>{t('appName')}</strong> — Open-Source Static PWA (MIT Code / CC BY-NC-SA 4.0 Educational Safety Data).
            </div>
            <div className="font-mono">
              Luật Hóa chất 69/2025/QH15 • NĐ 24, 25, 26/2026/NĐ-CP • GHS / GB 30000
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
