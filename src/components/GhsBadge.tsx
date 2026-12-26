import React from 'react';
import type { GhsPictogramCode } from '../types/chemical';
import { assetUrl, cn } from '../lib/utils';

const GHS_LABELS: Record<GhsPictogramCode, string> = {
  GHS01: 'GHS01 — Exploding Bomb',
  GHS02: 'GHS02 — Flammable',
  GHS03: 'GHS03 — Oxidizer',
  GHS04: 'GHS04 — Compressed Gas',
  GHS05: 'GHS05 — Corrosive',
  GHS06: 'GHS06 — Acute Toxicity',
  GHS07: 'GHS07 — Irritant / Harmful',
  GHS08: 'GHS08 — Serious Health Hazard',
  GHS09: 'GHS09 — Environmental Hazard',
};

interface GhsBadgeProps {
  code: GhsPictogramCode;
  size?: 'sm' | 'md' | 'lg';
  showCode?: boolean;
}

export const GhsBadge: React.FC<GhsBadgeProps> = ({
  code,
  size = 'md',
  showCode = false,
}) => {
  const dim =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-16 h-16' : 'w-11 h-11';

  return (
    <div
      title={GHS_LABELS[code]}
      className="inline-flex flex-col items-center gap-1"
    >
      <img
        src={assetUrl(`ghs/${code}.svg`)}
        alt={GHS_LABELS[code]}
        loading="lazy"
        className={cn(dim, 'select-none drop-shadow-2xs')}
      />
      {showCode && (
        <span className="font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300">
          {code}
        </span>
      )}
    </div>
  );
};
