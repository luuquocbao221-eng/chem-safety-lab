import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2, Grid3X3, ShieldAlert, ExternalLink } from 'lucide-react';
import { getIncompatibilityMatrix } from '../data/registry';
import type { IncompatibilitySeverity } from '../types/chemical';
import { cn, tText } from '../lib/utils';

export const MatrixPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const matrix = getIncompatibilityMatrix();

  const pairLookup = useMemo(() => {
    const map = new Map<string, (typeof matrix.pairs)[number]>();
    for (const p of matrix.pairs) {
      map.set(`${p.groupA}::${p.groupB}`, p);
      map.set(`${p.groupB}::${p.groupA}`, p);
    }
    return map;
  }, [matrix.pairs]);

  const defaultPair = useMemo(
    () =>
      matrix.pairs.find((p) => p.severity === 'incompatible') || matrix.pairs[0],
    [matrix.pairs]
  );

  const [selectedKey, setSelectedKey] = useState<string | null>(
    defaultPair ? `${defaultPair.groupA}::${defaultPair.groupB}` : null
  );

  const selectedPair = selectedKey ? pairLookup.get(selectedKey) : undefined;
  const groupMap = useMemo(
    () => new Map(matrix.groups.map((g) => [g.id, g])),
    [matrix.groups]
  );

  const renderBadge = (sev: IncompatibilitySeverity) => {
    if (sev === 'incompatible') {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-rose-600 text-white font-bold text-xs">
          ✕
        </span>
      );
    }
    if (sev === 'caution') {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-amber-400 text-slate-950 font-bold text-xs">
          !
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
        ✓
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
          <Grid3X3 className="w-6 h-6 text-rose-600" />
          {t('matrix.title')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          {t('matrix.subtitle')}
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
          <div className="flex items-center gap-2">
            {renderBadge('incompatible')}
            <span className="font-semibold text-rose-700 dark:text-rose-400">
              {t('matrix.legendIncompatible')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {renderBadge('caution')}
            <span className="font-semibold text-amber-700 dark:text-amber-400">
              {t('matrix.legendCaution')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {renderBadge('compatible')}
            <span className="text-slate-600 dark:text-slate-300">
              {t('matrix.legendCompatible')}
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* 2D MATRIX TABLE */}
        <div className="xl:col-span-8 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="p-2 text-left bg-slate-100 dark:bg-slate-800 rounded-tl-lg min-w-36">
                  Nhóm / Group
                </th>
                {matrix.groups.map((g) => (
                  <th
                    key={g.id}
                    className="p-2 text-center bg-slate-100 dark:bg-slate-800 font-semibold min-w-20"
                  >
                    <div className="leading-tight">{tText(g.label, lang)}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.groups.map((rowGroup) => (
                <tr
                  key={rowGroup.id}
                  className="border-t border-slate-200 dark:border-slate-800"
                >
                  <th className="p-2.5 text-left bg-slate-50 dark:bg-slate-950 font-semibold">
                    <div>{tText(rowGroup.label, lang)}</div>
                    <div className="text-[10px] font-normal text-slate-500 mt-0.5">
                      {tText(rowGroup.examples, lang)}
                    </div>
                  </th>
                  {matrix.groups.map((colGroup) => {
                    const key = `${rowGroup.id}::${colGroup.id}`;
                    const pair = pairLookup.get(key);
                    const sev = pair?.severity ?? 'compatible';
                    const isSelected =
                      selectedKey === key ||
                      selectedKey === `${colGroup.id}::${rowGroup.id}`;
                    return (
                      <td key={colGroup.id} className="p-1 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedKey(key)}
                          aria-label={`${tText(rowGroup.label, lang)} × ${tText(
                            colGroup.label,
                            lang
                          )}`}
                          className={cn(
                            'w-full h-11 rounded-lg flex items-center justify-center transition-all cursor-pointer',
                            isSelected
                              ? 'ring-2 ring-sky-500 bg-sky-50 dark:bg-sky-950'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                          )}
                        >
                          {renderBadge(sev)}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* INSPECTOR PANEL */}
        <div className="xl:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 xl:sticky xl:top-20">
          {!selectedPair ? (
            <p className="text-xs sm:text-sm text-slate-500">
              {t('matrix.selectCellPrompt')}
            </p>
          ) : (
            <>
              <div className="space-y-1.5 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  {selectedPair.severity === 'incompatible' ? (
                    <ShieldAlert className="w-5 h-5 text-rose-600" />
                  ) : selectedPair.severity === 'caution' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  )}
                  <span className="text-xs font-mono uppercase font-bold text-slate-500">
                    {selectedPair.hazardCategory}
                  </span>
                </div>
                <h2 className="text-base font-bold">
                  {tText(groupMap.get(selectedPair.groupA)?.label, lang)} ×{' '}
                  {tText(groupMap.get(selectedPair.groupB)?.label, lang)}
                </h2>
                <p className="text-xs text-slate-500">
                  {tText(groupMap.get(selectedPair.groupA)?.examples, lang)} ↔{' '}
                  {tText(groupMap.get(selectedPair.groupB)?.examples, lang)}
                </p>
              </div>

              <div
                className={cn(
                  'p-3.5 rounded-xl border text-xs sm:text-sm leading-relaxed',
                  selectedPair.severity === 'incompatible'
                    ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-100'
                    : selectedPair.severity === 'caution'
                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900'
                )}
              >
                {tText(selectedPair.warningSummary, lang)}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm space-y-1">
                <div className="font-bold text-slate-800 dark:text-slate-200">
                  {t('matrix.storageRuleLabel')}
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tText(selectedPair.storageRule, lang)}
                </p>
              </div>
            </>
          )}

          {matrix.nguon.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 space-y-1">
              <div className="font-semibold">
                {t('detail.fields.sourcesTitle')} ({matrix.updatedAt})
              </div>
              {matrix.nguon.map((s, i) => (
                <div key={i} className="flex flex-wrap items-center gap-1">
                  <span>• {s.name}</span>
                  {s.url && (
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-sky-600 hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
