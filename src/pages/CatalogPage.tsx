import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FlaskConical,
  Grid3X3,
  GraduationCap,
  Lock,
  Search,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { getAllGroupAChemicals, getAllGroupBItems } from '../data/registry';
import { GhsBadge } from '../components/GhsBadge';
import { cn, tText } from '../lib/utils';

type GroupTab = 'A' | 'B';
type CategoryFilter =
  | 'all'
  | 'full'
  | 'acid'
  | 'alkali'
  | 'oxidizer'
  | 'organic_solvent'
  | 'other';

export const CatalogPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const groupA = getAllGroupAChemicals();
  const groupB = getAllGroupBItems();

  const [activeTab, setActiveTab] = useState<GroupTab>('A');
  const [query, setQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  const filteredA = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groupA.filter((c) => {
      if (categoryFilter === 'full' && c.dataCompleteness !== 'full') return false;
      if (categoryFilter === 'acid' && c.category !== 'acid') return false;
      if (categoryFilter === 'alkali' && c.category !== 'alkali') return false;
      if (categoryFilter === 'oxidizer' && c.category !== 'oxidizer') return false;
      if (categoryFilter === 'organic_solvent' && c.category !== 'organic_solvent')
        return false;
      if (
        categoryFilter === 'other' &&
        c.category !== 'inorganic_salt' &&
        c.category !== 'disinfectant_aldehyde'
      ) {
        return false;
      }

      if (!q) return true;
      const haystack = [
        c.id,
        c.identity.name.vi,
        c.identity.name.en,
        c.identity.name.zh,
        c.identity.chineseGb.hanzi,
        c.identity.chineseGb.pinyin,
        c.identity.iupacName,
        c.identity.formula,
        c.identity.formulaDisplay,
        c.identity.cas,
        c.identity.unNumber,
        ...c.identity.tradeNames.vi,
        ...c.identity.tradeNames.en,
        ...c.identity.tradeNames.zh,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [groupA, query, categoryFilter]);

  const filteredB = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groupB;
    return groupB.filter((item) => {
      const haystack = [
        item.id,
        item.name.vi,
        item.name.en,
        item.name.zh,
        item.chineseGb.hanzi,
        item.chineseGb.pinyin,
        ...item.representativeFormulas,
        ...item.casExamples,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [groupB, query]);

  return (
    <div className="space-y-6">
      {/* HERO & QUICK MODULE BAR */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-3xl space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('catalog.heroTitle')}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('catalog.heroSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-2.5 shrink-0">
            <Link
              to="/lab"
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-xs transition-colors"
            >
              <FlaskConical className="w-4 h-4 shrink-0" />
              <span>{t('nav.lab')}</span>
            </Link>
            <Link
              to="/matrix"
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors"
            >
              <Grid3X3 className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{t('nav.matrix')}</span>
            </Link>
            <Link
              to="/training"
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors"
            >
              <GraduationCap className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>{t('nav.training')}</span>
            </Link>
          </div>
        </div>

        {/* SEARCH & GROUP TABS */}
        <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('catalog.searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('A')}
              className={cn(
                'px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
                activeTab === 'A'
                  ? 'bg-slate-900 text-white dark:bg-sky-600'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              )}
            >
              {t('catalog.tabGroupA')} ({groupA.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('B')}
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
                activeTab === 'B'
                  ? 'bg-rose-700 text-white'
                  : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800/70 hover:bg-rose-100 dark:hover:bg-rose-900/50'
              )}
            >
              <Lock className="w-3.5 h-3.5" />
              {t('catalog.tabGroupB')} ({groupB.length})
            </button>
          </div>

          {activeTab === 'A' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: t('catalog.filterAll') },
                  { id: 'full', label: t('catalog.filterFull') },
                  { id: 'acid', label: t('catalog.filterAcid') },
                  { id: 'alkali', label: t('catalog.filterAlkali') },
                  { id: 'oxidizer', label: t('catalog.filterOxidizer') },
                  { id: 'organic_solvent', label: t('catalog.filterSolvent') },
                  { id: 'other', label: t('catalog.filterSalt') },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCategoryFilter(f.id)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer',
                    categoryFilter === f.id
                      ? 'bg-sky-50 border-sky-500 text-sky-700 dark:bg-sky-950/80 dark:border-sky-500 dark:text-sky-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* GROUP A GRID */}
      {activeTab === 'A' && (
        <section>
          {filteredA.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
              {t('catalog.noResults')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredA.map((chem) => (
                <article
                  key={chem.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-2xs hover:border-sky-400 dark:hover:border-sky-500/70 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-lg font-bold text-sky-700 dark:text-sky-400">
                          {chem.identity.formulaDisplay}
                        </span>
                        <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                          {tText(chem.identity.name, lang)}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {chem.identity.chineseGb.hanzi} ({chem.identity.chineseGb.pinyin}) • CAS{' '}
                          <span className="font-mono">{chem.identity.cas}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {chem.identity.ghs.pictograms.slice(0, 3).map((code) => (
                          <GhsBadge key={code} code={code} size="sm" />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {chem.dataCompleteness === 'full' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 className="w-3 h-3" />
                          {t('catalog.badgeFull')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {t('catalog.badgeScaffold')}
                        </span>
                      )}

                      {chem.aqueousDilutionSupported ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                          {t('catalog.badgeDilutable')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          {t('catalog.badgeNonAqueous')}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {tText(chem.vietnamLegal.classification, lang)}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                    <Link
                      to={`/chemicals/${chem.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
                    >
                      <span>{t('catalog.viewDetail')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {chem.aqueousDilutionSupported && (
                      <Link
                        to={`/lab?chem=${chem.id}`}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-sky-300 dark:border-sky-700 bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 text-xs font-semibold transition-colors"
                      >
                        <FlaskConical className="w-3.5 h-3.5" />
                        <span>{t('catalog.openInLab')}</span>
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* GROUP B RESTRICTED GRID */}
      {activeTab === 'B' && (
        <section className="space-y-4">
          <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-4 flex items-start gap-3 text-rose-950 dark:text-rose-100">
            <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm space-y-1">
              <div className="font-bold">{t('restricted.bannerTitle')}</div>
              <p>{t('restricted.bannerDesc')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredB.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-rose-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 p-4 shadow-2xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800 mb-1.5">
                        <Lock className="w-3 h-3" />
                        {t('catalog.badgeRestricted')}
                      </span>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        {tText(item.name, lang)}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.chineseGb.hanzi} ({item.chineseGb.pinyin})
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.ghsPictograms.slice(0, 3).map((code) => (
                        <GhsBadge key={code} code={code} size="sm" />
                      ))}
                    </div>
                  </div>

                  <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                    {item.representativeFormulas.join(' • ')}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {tText(item.vietnamLegalStatus, lang)}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <Link
                    to={`/restricted/${item.id}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold transition-colors"
                  >
                    <span>{t('catalog.viewRestricted')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
