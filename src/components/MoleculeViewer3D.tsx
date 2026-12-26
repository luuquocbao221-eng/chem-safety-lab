import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcw, RefreshCw } from 'lucide-react';
import { assetUrl, cn } from '../lib/utils';

type RenderStyle = 'ballstick' | 'spacefill' | 'stick';

interface MoleculeViewer3DProps {
  sdfPath: string;
  pubchemCid: number;
  formulaDisplay: string;
}

export const MoleculeViewer3D: React.FC<MoleculeViewer3DProps> = ({
  sdfPath,
  pubchemCid,
  formulaDisplay,
}) => {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const viewerRef = useRef<any>(null);

  const [style, setStyle] = useState<RenderStyle>('ballstick');
  const [spinning, setSpinning] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<boolean>(false);

  const applyViewerStyle = (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    viewer: any,
    nextStyle: RenderStyle
  ) => {
    if (!viewer) return;
    viewer.setStyle({}, {});
    if (nextStyle === 'ballstick') {
      viewer.setStyle(
        {},
        {
          stick: { radius: 0.15, colorscheme: 'Jmol' },
          sphere: { scale: 0.28, colorscheme: 'Jmol' },
        }
      );
    } else if (nextStyle === 'spacefill') {
      viewer.setStyle({}, { sphere: { scale: 0.85, colorscheme: 'Jmol' } });
    } else {
      viewer.setStyle({}, { stick: { radius: 0.22, colorscheme: 'Jmol' } });
    }
    viewer.render();
  };

  useEffect(() => {
    let cancelled = false;

    async function init() {
      setErrorMsg(null);
      setLoaded(false);

      if (!containerRef.current) return;

      try {
        const $3Dmol = await import('3dmol');
        if (cancelled || !containerRef.current) return;

        let sdfText = '';
        const localUrl = assetUrl(sdfPath);
        const res = await fetch(localUrl);
        if (res.ok) {
          sdfText = await res.text();
        } else {
          // Online fallback to PubChem SDF only if local file wasn't found
          const fallback = await fetch(
            `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${pubchemCid}/SDF?record_type=3d`
          );
          if (!fallback.ok) throw new Error('Unable to load local or PubChem SDF');
          sdfText = await fallback.text();
        }

        if (cancelled || !containerRef.current) return;
        containerRef.current.innerHTML = '';

        const viewer = $3Dmol.createViewer(containerRef.current, {
          backgroundColor: '#0f172a',
          antialias: true,
        });

        viewer.addModel(sdfText, 'sdf');
        applyViewerStyle(viewer, style);
        viewer.zoomTo();
        viewer.render();

        viewerRef.current = viewer;
        setLoaded(true);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'WebGL / 3D viewer unavailable on this device'
          );
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      if (viewerRef.current) {
        try {
          viewerRef.current.spin(false);
          viewerRef.current.clear();
        } catch {
          // ignore cleanup issues
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sdfPath, pubchemCid]);

  useEffect(() => {
    if (viewerRef.current && loaded) {
      applyViewerStyle(viewerRef.current, style);
    }
  }, [style, loaded]);

  useEffect(() => {
    if (viewerRef.current && loaded) {
      try {
        viewerRef.current.spin(spinning ? 'y' : false);
      } catch {
        // ignore
      }
    }
  }, [spinning, loaded]);

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-800/90 border-b border-slate-700 text-xs text-slate-200">
        <span className="font-semibold">
          {t('detail.fields.view3d')} • <span className="font-mono text-sky-400">{formulaDisplay}</span>
        </span>

        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'ballstick', label: t('detail.fields.styleBallStick') },
              { id: 'spacefill', label: t('detail.fields.styleSpaceFill') },
              { id: 'stick', label: t('detail.fields.styleStick') },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setStyle(btn.id)}
              className={cn(
                'px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer',
                style === btn.id
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              )}
            >
              {btn.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setSpinning((s) => !s)}
            className={cn(
              'inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer',
              spinning
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            )}
          >
            <RefreshCw className={cn('w-3 h-3', spinning && 'animate-spin')} />
            {t('detail.fields.toggleSpin')}
          </button>

          <button
            type="button"
            onClick={() => {
              if (viewerRef.current) {
                viewerRef.current.zoomTo();
                viewerRef.current.render();
              }
            }}
            title={t('detail.fields.resetView')}
            className="p-1 rounded bg-slate-700 text-slate-300 hover:bg-slate-600 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="relative w-full h-64 sm:h-72 bg-slate-950">
        <div ref={containerRef} className="w-full h-full relative" />
        {errorMsg && (
          <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-slate-300 bg-slate-950/90">
            <div>
              <p className="font-semibold text-amber-400 mb-1">3D WebGL Preview Notice</p>
              <p>{errorMsg}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
