import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  FlaskConical,
  Grid3X3,
  Printer,
  ShieldAlert,
  ExternalLink,
  Info,
  ArrowRight,
} from 'lucide-react';
import { getGroupAChemicalById } from '../data/registry';
import { GhsBadge } from '../components/GhsBadge';
import { MoleculeViewer3D } from '../components/MoleculeViewer3D';
import { assetUrl, tText } from '../lib/utils';

export const ChemicalDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const chem = getGroupAChemicalById(id);
  if (!chem) {
    return <Navigate to="/" replace />;
  }

  const sectionAnchors = [
    { id: 'sec-1', label: t('detail.sections.s1') },
    { id: 'sec-2', label: t('detail.sections.s2') },
    { id: 'sec-3', label: t('detail.sections.s3') },
    { id: 'sec-4', label: t('detail.sections.s4') },
    { id: 'sec-5', label: t('detail.sections.s5') },
    { id: 'sec-6', label: t('detail.sections.s6') },
    { id: 'sec-7', label: t('detail.sections.s7') },
    { id: 'sec-8', label: t('detail.sections.s8') },
    { id: 'sec-9', label: t('detail.sections.s9') },
    { id: 'sec-10', label: t('detail.sections.s10') },
    { id: 'sec-11', label: t('detail.sections.s11') },
    { id: 'sec-12', label: t('detail.sections.s12') },
  ];

  const signalWordText =
    chem.identity.ghs.signalWord === 'danger'
      ? t('detail.fields.signalDanger')
      : chem.identity.ghs.signalWord === 'warning'
      ? t('detail.fields.signalWarning')
      : t('detail.fields.signalNone');

  return (
    <div className="space-y-6">
      {/* TOP BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('detail.backToCatalog')}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {chem.aqueousDilutionSupported && (
            <Link
              to={`/lab?chem=${chem.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold shadow-2xs"
            >
              <FlaskConical className="w-4 h-4" />
              {t('detail.simulateDilution')}
            </Link>
          )}
          <Link
            to="/matrix"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Grid3X3 className="w-4 h-4 text-rose-500" />
            {t('detail.checkMatrix')}
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {t('detail.printCard')}
          </button>
        </div>
      </div>

      {/* HEADER SUMMARY */}
      <header className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-2xl font-extrabold text-sky-700 dark:text-sky-400">
                {chem.identity.formulaDisplay}
              </span>
              {chem.identity.ghs.signalWord !== 'none' && (
                <span
                  className={
                    chem.identity.ghs.signalWord === 'danger'
                      ? 'px-2.5 py-0.5 rounded text-xs font-bold bg-rose-600 text-white'
                      : 'px-2.5 py-0.5 rounded text-xs font-bold bg-amber-500 text-slate-950'
                  }
                >
                  {signalWordText}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {tText(chem.identity.name, lang)}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              VI: <strong>{chem.identity.name.vi}</strong> • EN:{' '}
              <strong>{chem.identity.name.en}</strong> • 中文 (GB):{' '}
              <strong>
                {chem.identity.chineseGb.hanzi} ({chem.identity.chineseGb.pinyin})
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {chem.identity.ghs.pictograms.map((code) => (
              <GhsBadge key={code} code={code} size="lg" showCode />
            ))}
          </div>
        </div>
      </header>

      {/* LAYOUT WITH STICKY TOC */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 lg:sticky lg:top-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 no-print">
          <nav className="space-y-1 text-xs">
            {sectionAnchors.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="block px-2.5 py-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-sky-600 dark:hover:text-sky-400 font-medium transition-colors"
              >
                {sec.label}
              </a>
            ))}
          </nav>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {/* 1. IDENTITY & GHS */}
          <section
            id="sec-1"
            className="scroll-mt-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h2 className="text-lg font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
              {t('detail.sections.s1')}
            </h2>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.iupac')}</dt>
                <dd className="font-semibold mt-0.5">{chem.identity.iupacName}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.chineseGb')}</dt>
                <dd className="font-semibold mt-0.5">
                  {chem.identity.chineseGb.hanzi} ({chem.identity.chineseGb.pinyin})
                  <div className="text-[11px] font-mono text-slate-500">
                    {chem.identity.chineseGb.gbStandardRef}
                  </div>
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.cas')}</dt>
                <dd className="font-mono font-bold mt-0.5">{chem.identity.cas}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.hsCode')}</dt>
                <dd className="font-mono font-semibold mt-0.5">{chem.identity.hsCode}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.unNumber')}</dt>
                <dd className="font-mono font-semibold mt-0.5">{chem.identity.unNumber}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">
                  {t('detail.fields.smiles')} / {t('detail.fields.pubchemCid')}
                </dt>
                <dd className="font-mono text-xs mt-0.5 break-all">
                  {chem.identity.smiles} • CID {chem.identity.pubchemCid}
                </dd>
              </div>
              <div className="sm:col-span-2 lg:col-span-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.tradeNames')}</dt>
                <dd className="font-medium mt-0.5">
                  VI: {chem.identity.tradeNames.vi.join(', ')} | EN:{' '}
                  {chem.identity.tradeNames.en.join(', ')} | ZH:{' '}
                  {chem.identity.tradeNames.zh.join('、')}
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-lg border border-rose-200 dark:border-rose-900/70 bg-rose-50/60 dark:bg-rose-950/30">
                <h3 className="text-xs font-bold uppercase tracking-wide text-rose-700 dark:text-rose-300 mb-2">
                  {t('detail.fields.hStatements')}
                </h3>
                <ul className="space-y-1.5 text-xs">
                  {chem.identity.ghs.hStatements.map((h) => (
                    <li key={h.code}>
                      <span className="font-mono font-bold text-rose-700 dark:text-rose-400 mr-1.5">
                        {h.code}:
                      </span>
                      {tText(h.text, lang)}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-lg border border-sky-200 dark:border-sky-900/70 bg-sky-50/60 dark:bg-sky-950/30">
                <h3 className="text-xs font-bold uppercase tracking-wide text-sky-700 dark:text-sky-300 mb-2">
                  {t('detail.fields.pStatements')}
                </h3>
                <ul className="space-y-1.5 text-xs">
                  {chem.identity.ghs.pStatements.map((p) => (
                    <li key={p.code}>
                      <span className="font-mono font-bold text-sky-700 dark:text-sky-400 mr-1.5">
                        {p.code}:
                      </span>
                      {tText(p.text, lang)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 2. 2D & 3D MOLECULAR STRUCTURE */}
          <section
            id="sec-2"
            className="scroll-mt-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h2 className="text-lg font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
              {t('detail.sections.s2')}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-5 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-950">
                <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  {t('detail.fields.view2d')}
                </div>
                <div className="flex-1 flex items-center justify-center p-4 min-h-56 bg-white dark:bg-slate-100 rounded-b-xl">
                  <img
                    src={assetUrl(chem.structure.svg2dPath)}
                    alt={`${chem.identity.formula} 2D structure`}
                    className="max-h-48 w-auto object-contain"
                  />
                </div>
              </div>

              <div className="md:col-span-7">
                <MoleculeViewer3D
                  sdfPath={chem.structure.sdf3dPath}
                  pubchemCid={chem.identity.pubchemCid}
                  formulaDisplay={chem.identity.formulaDisplay}
                />
              </div>
            </div>

            <dl className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.bondType')}</dt>
                <dd className="mt-1 font-medium">{tText(chem.structure.bondType, lang)}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.geometry')}</dt>
                <dd className="mt-1 font-medium">
                  {tText(chem.structure.molecularGeometry, lang)}
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.polarity')}</dt>
                <dd className="mt-1 font-medium">{tText(chem.structure.polarity, lang)}</dd>
              </div>
            </dl>
          </section>

          {/* 3. PROPERTIES */}
          <section
            id="sec-3"
            className="scroll-mt-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h2 className="text-lg font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
              {t('detail.sections.s3')}
            </h2>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.molarMass')}</dt>
                <dd className="font-mono font-bold mt-0.5">
                  {chem.properties.molarMass} g/mol
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.appearance')}</dt>
                <dd className="mt-0.5">{tText(chem.properties.appearance, lang)}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.density')}</dt>
                <dd className="mt-0.5">{tText(chem.properties.density, lang)}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.meltingPoint')}</dt>
                <dd className="mt-0.5">{tText(chem.properties.meltingPoint, lang)}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.boilingPoint')}</dt>
                <dd className="mt-0.5">{tText(chem.properties.boilingPoint, lang)}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.solubility')}</dt>
                <dd className="mt-0.5">{tText(chem.properties.solubilityInWater, lang)}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.ph')}</dt>
                <dd className="mt-0.5">{tText(chem.properties.ph, lang)}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.vaporPressure')}</dt>
                <dd className="mt-0.5">{tText(chem.properties.vaporPressure, lang)}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">
                  {t('detail.fields.flashPoint')} / {t('detail.fields.explosiveLimits')}
                </dt>
                <dd className="mt-0.5">
                  {tText(chem.properties.flashPoint, lang)} •{' '}
                  {tText(chem.properties.explosiveLimits, lang)}
                </dd>
              </div>
            </dl>
          </section>

          {/* 4. COMMERCIAL GRADES & CONVERSION TABLE */}
          <section
            id="sec-4"
            className="scroll-mt-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h2 className="text-lg font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
              {t('detail.sections.s4')}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="space-y-2">
                <h3 className="font-semibold text-slate-700 dark:text-slate-200">
                  {t('detail.fields.commonConc')}
                </h3>
                <ul className="space-y-1.5">
                  {chem.commercialGrades.commonConcentrations.map((cc, idx) => (
                    <li
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2"
                    >
                      <span>{tText(cc.label, lang)}</span>
                      <span className="font-mono text-xs text-sky-700 dark:text-sky-400">
                        {cc.massPercent}% w/w (ρ ≈ {cc.densityAt20C})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-slate-700 dark:text-slate-200">
                  {t('detail.fields.purityGrades')}
                </h3>
                <ul className="space-y-1.5">
                  {chem.commercialGrades.purityGrades.map((pg, idx) => (
                    <li
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950"
                    >
                      <strong className="font-mono text-sky-700 dark:text-sky-400 mr-1.5">
                        [{pg.grade}]
                      </strong>
                      {tText(pg.description, lang)}
                    </li>
                  ))}
                </ul>
                <div className="pt-1">
                  <span className="text-xs text-slate-500 mr-2">
                    {t('detail.fields.standards')}:
                  </span>
                  <span className="font-mono text-xs">
                    {chem.commercialGrades.standards.join(' • ')}
                  </span>
                </div>
              </div>
            </div>

            {chem.commercialGrades.conversionTable.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">
                  {t('detail.fields.conversionTable')}
                </h3>
                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-xs sm:text-sm text-left">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                      <tr>
                        <th className="px-3 py-2 font-semibold">{t('detail.fields.massPct')}</th>
                        <th className="px-3 py-2 font-semibold">{t('detail.fields.densityCol')}</th>
                        <th className="px-3 py-2 font-semibold">{t('detail.fields.gPerL')}</th>
                        <th className="px-3 py-2 font-semibold">{t('detail.fields.molPerL')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
                      {chem.commercialGrades.conversionTable.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-950/60">
                          <td className="px-3 py-2 font-semibold">{row.massPercent}%</td>
                          <td className="px-3 py-2">{row.densityGPerMl}</td>
                          <td className="px-3 py-2">{row.gPerL}</td>
                          <td className="px-3 py-2 text-sky-700 dark:text-sky-400">
                            {row.molPerL} M
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* 5. SIMULATED DILUTION CALLOUT */}
          <section
            id="sec-5"
            className="scroll-mt-20 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 p-5 space-y-3"
          >
            <h2 className="text-lg font-bold text-sky-950 dark:text-sky-100">
              {t('detail.sections.s5')}
            </h2>

            {chem.aqueousDilutionSupported ? (
              <div className="space-y-3 text-xs sm:text-sm">
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {tText(chem.dilutionParams.additionOrderRule, lang)}
                </p>
                {chem.aqueousDilutionNote && (
                  <p className="text-amber-800 dark:text-amber-300 text-xs">
                    {tText(chem.aqueousDilutionNote, lang)}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {t('lab.containersOk')}
                    </div>
                    <div className="mt-1">
                      {tText(chem.dilutionParams.recommendedContainers, lang)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="font-semibold text-rose-700 dark:text-rose-400">
                      {t('lab.containersBad')}
                    </div>
                    <div className="mt-1">
                      {tText(chem.dilutionParams.incompatibleContainers, lang)}
                    </div>
                  </div>
                </div>
                <Link
                  to={`/lab?chem=${chem.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold shadow-xs"
                >
                  <FlaskConical className="w-4 h-4" />
                  <span>{t('detail.simulateDilution')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                <Info className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold mb-1">{t('catalog.badgeNonAqueous')}</div>
                  <p>
                    {chem.aqueousDilutionNote
                      ? tText(chem.aqueousDilutionNote, lang)
                      : tText(chem.properties.solubilityInWater, lang)}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* 6. TEXTBOOK INDUSTRIAL PRODUCTION */}
          <section
            id="sec-6"
            className="scroll-mt-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h2 className="text-lg font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
              {t('detail.sections.s6')}
            </h2>

            <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300">
              {t('detail.fields.textbookNotice')}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <div className="text-slate-500 text-xs">{t('detail.fields.processName')}</div>
                <div className="font-bold mt-0.5">
                  {tText(chem.industrialProduction.processName, lang)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <div className="text-slate-500 text-xs">{t('detail.fields.feedstocks')}</div>
                <div className="font-medium mt-0.5">
                  {tText(chem.industrialProduction.feedstocks, lang)}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 text-sky-300 font-mono text-xs sm:text-sm text-center">
              {chem.industrialProduction.overallEquation}
            </div>

            {/* Block Diagram Steps */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {chem.industrialProduction.blockDiagramSteps.map((step, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 relative"
                >
                  <div className="text-[11px] font-mono font-bold text-sky-600 dark:text-sky-400">
                    STEP {idx + 1}
                  </div>
                  <div className="font-bold text-xs sm:text-sm mt-0.5">
                    {tText(step.stepTitle, lang)}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    {tText(step.description, lang)}
                  </p>
                </div>
              ))}
            </div>

            <div className="text-xs sm:text-sm">
              <strong className="font-semibold">{t('detail.fields.economicSig')}: </strong>
              {tText(chem.industrialProduction.economicSignificance, lang)}
            </div>
          </section>

          {/* 7. APPLICATIONS */}
          <section
            id="sec-7"
            className="scroll-mt-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h2 className="text-lg font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
              {t('detail.sections.s7')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              {chem.applications.byIndustry.map((app, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {tText(app.industry, lang)}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {tText(app.role, lang)}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-emerald-950/30 text-xs sm:text-sm">
              <div className="font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                {t('detail.fields.vnContext')}
              </div>
              <p>{tText(chem.applications.vietnamAndDongNaiContext, lang)}</p>
            </div>
          </section>

          {/* 8. DEGRADATION, SPOILAGE & STORAGE */}
          <section
            id="sec-8"
            className="scroll-mt-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
          >
            <h2 className="text-lg font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
              {t('detail.sections.s8')}
            </h2>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="font-semibold text-amber-700 dark:text-amber-400">
                  {t('detail.fields.mechanism')}
                </dt>
                <dd className="mt-1">{tText(chem.degradationAndStorage.mechanism, lang)}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="font-semibold text-amber-700 dark:text-amber-400">
                  {t('detail.fields.visualSigns')}
                </dt>
                <dd className="mt-1">{tText(chem.degradationAndStorage.visualSigns, lang)}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="font-semibold text-rose-700 dark:text-rose-400">
                  {t('detail.fields.accelerators')}
                </dt>
                <dd className="mt-1">
                  {tText(chem.degradationAndStorage.acceleratingFactors, lang)}
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {t('detail.fields.storage')}
                </dt>
                <dd className="mt-1">
                  {tText(chem.degradationAndStorage.storageInstructions, lang)}
                </dd>
              </div>
              <div className="md:col-span-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="font-semibold text-slate-700 dark:text-slate-200">
                  {t('detail.fields.shelfLife')}
                </dt>
                <dd className="mt-1">{tText(chem.degradationAndStorage.shelfLife, lang)}</dd>
              </div>
            </dl>
          </section>

          {/* 9. FORMULA & OPERATIONAL ERROR RISKS */}
          <section
            id="sec-9"
            className="scroll-mt-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
          >
            <h2 className="text-lg font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
              {t('detail.sections.s9')}
            </h2>

            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead className="bg-slate-100 dark:bg-slate-800">
                  <tr>
                    <th className="px-3 py-2.5 font-bold text-rose-700 dark:text-rose-400 w-1/3">
                      {t('detail.fields.mistakeCol')}
                    </th>
                    <th className="px-3 py-2.5 font-bold text-amber-700 dark:text-amber-400 w-1/3">
                      {t('detail.fields.consequenceCol')}
                    </th>
                    <th className="px-3 py-2.5 font-bold text-emerald-700 dark:text-emerald-400 w-1/3">
                      {t('detail.fields.correctWayCol')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {chem.operationalRisks.map((row, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="px-3 py-3 font-medium">{tText(row.mistake, lang)}</td>
                      <td className="px-3 py-3 text-slate-700 dark:text-slate-300">
                        {tText(row.consequence, lang)}
                      </td>
                      <td className="px-3 py-3 text-slate-800 dark:text-slate-200">
                        {tText(row.correctWay, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 10. INCOMPATIBILITIES */}
          <section
            id="sec-10"
            className="scroll-mt-20 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <h2 className="text-lg font-bold text-rose-700 dark:text-rose-400 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5" />
                {t('detail.sections.s10')}
              </h2>
              <Link
                to="/matrix"
                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
              >
                {t('detail.checkMatrix')} →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
              {chem.incompatibilitySummary.map((inc, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60"
                >
                  <div className="font-bold text-rose-800 dark:text-rose-300">
                    ✕ {tText(inc.targetGroup, lang)}
                  </div>
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                    {tText(inc.hazardWarning, lang)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 11. EHS SAFETY, FIRST AID & QCVN */}
          <section
            id="sec-11"
            className="scroll-mt-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h2 className="text-lg font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
              {t('detail.sections.s11')}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="p-3.5 rounded-lg bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900">
                <div className="font-bold text-sky-800 dark:text-sky-300">
                  {t('detail.fields.mandatoryPpe')}
                </div>
                <p className="mt-1">{tText(chem.safety.mandatoryPpe, lang)}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950">
                <div className="font-bold">{t('detail.fields.ventilation')}</div>
                <p className="mt-1">
                  {tText(chem.safety.ventilationAndEmergencyEquipment, lang)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <div className="font-bold text-rose-700 dark:text-rose-400">
                  {t('detail.fields.firstAidEye')}
                </div>
                <p className="mt-1">{tText(chem.safety.firstAid.eye, lang)}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <div className="font-bold text-rose-700 dark:text-rose-400">
                  {t('detail.fields.firstAidSkin')}
                </div>
                <p className="mt-1">{tText(chem.safety.firstAid.skin, lang)}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <div className="font-bold text-rose-700 dark:text-rose-400">
                  {t('detail.fields.firstAidInhalation')}
                </div>
                <p className="mt-1">{tText(chem.safety.firstAid.inhalation, lang)}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <div className="font-bold text-rose-700 dark:text-rose-400">
                  {t('detail.fields.firstAidIngestion')}
                </div>
                <p className="mt-1">{tText(chem.safety.firstAid.ingestion, lang)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <div className="font-bold">{t('detail.fields.spillResponse')}</div>
                <p className="mt-1">{tText(chem.safety.spillResponse, lang)}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <div className="font-bold">{t('detail.fields.wasteQcvn')}</div>
                <p className="mt-1">{tText(chem.safety.wasteAndQcvn, lang)}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <div className="font-bold">{t('detail.fields.fireProtection')}</div>
                <p className="mt-1">{tText(chem.safety.fireProtection, lang)}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm">
              <div className="font-bold">
                {t('detail.fields.oelLimits')} ({chem.safety.occupationalExposureLimits.referenceStandard})
              </div>
              <div className="mt-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <strong>TWA:</strong>{' '}
                  {tText(chem.safety.occupationalExposureLimits.twa, lang)}
                </div>
                <div>
                  <strong>STEL / Ceiling:</strong>{' '}
                  {tText(chem.safety.occupationalExposureLimits.stel, lang)}
                </div>
              </div>
            </div>
          </section>

          {/* 12. VIETNAM LEGAL FRAMEWORK */}
          <section
            id="sec-12"
            className="scroll-mt-20 rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-white dark:bg-slate-900 p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <h2 className="text-lg font-bold">{t('detail.sections.s12')}</h2>
              <span className="font-mono text-xs px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                {t('detail.fields.legalVerifiedAt')}: {chem.vietnamLegal.legalVerifiedAt}
              </span>
            </div>

            <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.legalClass')}</dt>
                <dd className="font-bold mt-0.5">
                  {tText(chem.vietnamLegal.classification, lang)}
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.legalBasis')}</dt>
                <dd className="font-mono text-xs mt-0.5">
                  {chem.vietnamLegal.legalBasis.join(' • ')}
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.importDecl')}</dt>
                <dd className="mt-0.5">{tText(chem.vietnamLegal.importDeclaration, lang)}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">{t('detail.fields.licensing')}</dt>
                <dd className="mt-0.5">
                  {tText(chem.vietnamLegal.licensingAndControl, lang)}
                </dd>
              </div>
              <div className="md:col-span-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                <dt className="text-slate-500 text-xs">
                  {t('detail.fields.mixtureThreshold')}
                </dt>
                <dd className="mt-0.5">{tText(chem.vietnamLegal.mixtureThreshold, lang)}</dd>
              </div>
            </dl>
          </section>

          {/* SOURCES & LAST UPDATED */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/70 p-4 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-slate-800 dark:text-slate-200">
                {t('detail.fields.sourcesTitle')}
              </h3>
              <span className="font-mono text-slate-500">
                {t('detail.fields.updatedAt')}: {chem.updatedAt}
              </span>
            </div>
            <ul className="space-y-1 text-slate-600 dark:text-slate-400">
              {chem.nguon.map((src, idx) => (
                <li key={idx} className="flex flex-wrap items-center gap-1.5">
                  <span>•</span>
                  <strong className="text-slate-800 dark:text-slate-200">{src.name}</strong>
                  {src.refId && <span className="font-mono">({src.refId})</span>}
                  {src.note && <span>— {src.note}</span>}
                  {src.url && (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      <span>Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
