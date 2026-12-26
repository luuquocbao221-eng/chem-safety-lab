import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ExternalLink, Lock, ShieldAlert } from 'lucide-react';
import { getGroupBItemById } from '../data/registry';
import { GhsBadge } from '../components/GhsBadge';
import { tText } from '../lib/utils';

export const RestrictedDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const item = getGroupBItemById(id);
  if (!item) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-sky-600"
      >
        <ArrowLeft className="w-4 h-4" />
        {t('detail.backToCatalog')}
      </Link>

      {/* HARD LOCK BANNER */}
      <div className="rounded-2xl border-2 border-rose-500 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 p-5 flex items-start gap-3.5 text-rose-950 dark:text-rose-100">
        <ShieldAlert className="w-7 h-7 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-rose-700 text-white text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            {t('catalog.badgeRestricted')}
          </div>
          <h2 className="text-base sm:text-lg font-bold">{t('restricted.bannerTitle')}</h2>
          <p className="text-xs sm:text-sm leading-relaxed">{t('restricted.bannerDesc')}</p>
        </div>
      </div>

      {/* IDENTITY HEADER */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {tText(item.name, lang)}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              VI: {item.name.vi} • EN: {item.name.en} • 中文 (GB): {item.chineseGb.hanzi} (
              {item.chineseGb.pinyin}) [{item.chineseGb.gbStandardRef}]
            </p>
          </div>
          <div className="flex items-center gap-2">
            {item.ghsPictograms.map((code) => (
              <GhsBadge key={code} code={code} size="lg" showCode />
            ))}
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950">
            <dt className="text-slate-500 text-xs">{t('restricted.repFormulas')}</dt>
            <dd className="font-mono font-bold mt-1">
              {item.representativeFormulas.join(' • ')}
            </dd>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950">
            <dt className="text-slate-500 text-xs">{t('restricted.casExamples')}</dt>
            <dd className="font-mono font-semibold mt-1">{item.casExamples.join(', ')}</dd>
          </div>
        </dl>

        <div className="space-y-4 text-xs sm:text-sm">
          <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/50 dark:bg-indigo-950/30 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-indigo-900 dark:text-indigo-300">
                {t('restricted.legalStatus')}
              </h3>
              <span className="font-mono text-xs text-indigo-700 dark:text-indigo-300">
                {t('detail.fields.legalVerifiedAt')}: {item.legalVerifiedAt}
              </span>
            </div>
            <p className="leading-relaxed">{tText(item.vietnamLegalStatus, lang)}</p>
            <div className="font-mono text-xs text-slate-600 dark:text-slate-400 pt-1">
              {item.legalBasis.join(' • ')}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 space-y-1">
            <h3 className="font-bold text-rose-800 dark:text-rose-300">
              {t('restricted.hazardMechanism')}
            </h3>
            <p className="leading-relaxed">{tText(item.hazardSummary, lang)}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 space-y-1">
            <h3 className="font-bold text-slate-900 dark:text-white">
              {t('restricted.authorizedUses')}
            </h3>
            <p className="leading-relaxed">{tText(item.legitimateAuthorizedUses, lang)}</p>
          </div>

          <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-1">
            <h3 className="font-bold text-amber-900 dark:text-amber-300">
              {t('restricted.controlRationale')}
            </h3>
            <p className="leading-relaxed">{tText(item.controlRationale, lang)}</p>
          </div>
        </div>

        {/* SOURCES */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <strong className="text-slate-700 dark:text-slate-200">
              {t('detail.fields.sourcesTitle')}
            </strong>
            <span className="font-mono text-slate-500">
              {t('detail.fields.updatedAt')}: {item.updatedAt}
            </span>
          </div>
          <ul className="space-y-1 text-slate-600 dark:text-slate-400">
            {item.nguon.map((src, idx) => (
              <li key={idx} className="flex flex-wrap items-center gap-1.5">
                <span>•</span>
                <strong>{src.name}</strong>
                {src.refId && <span className="font-mono">({src.refId})</span>}
                {src.url && (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-sky-600 hover:underline"
                  >
                    <span>Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};
