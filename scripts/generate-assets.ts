import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const GHS_DIR = join(ROOT, 'public', 'ghs');
const SVG2D_DIR = join(ROOT, 'public', 'structures', '2d');
const SDF3D_DIR = join(ROOT, 'public', 'structures', '3d');

mkdirSync(GHS_DIR, { recursive: true });
mkdirSync(SVG2D_DIR, { recursive: true });
mkdirSync(SDF3D_DIR, { recursive: true });

// ============================================================================
// 1. GHS HAZARD PICTOGRAMS (128x128 SVG)
// ============================================================================

function wrapGhsSvg(title: string, innerGraphic: string): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" role="img" aria-label="${title}">`,
    `  <title>${title}</title>`,
    `  <polygon points="64,7 121,64 64,121 7,64" fill="#ffffff" stroke="#dc2626" stroke-width="8" stroke-linejoin="miter"/>`,
    innerGraphic,
    `</svg>`,
    ``,
  ].join('\n');
}

const GHS_PICTOGRAMS: Record<string, { title: string; svg: string }> = {
  GHS01: {
    title: 'GHS01 - Exploding Bomb',
    svg: `  <g fill="#0f172a">
    <!-- Bomb sphere & collar -->
    <circle cx="54" cy="73" r="11.5"/>
    <rect x="61" y="59" width="7" height="6" rx="1" transform="rotate(40 64.5 62)"/>
    <!-- Blast core & radiating spikes -->
    <path d="M67,59 L74,40 L73,54 L89,45 L77,58 L95,62 L78,66 L90,77 L75,71 L79,88 L68,75 L64,89 L61,77 L54,84 L58,72 L45,67 L58,64 L44,50 L60,58 L56,42 Z"/>
    <!-- Flying fragments -->
    <polygon points="39,55 46,58 43,63"/>
    <polygon points="82,36 87,39 81,43"/>
    <polygon points="94,70 100,69 96,75"/>
    <polygon points="41,81 47,79 45,86"/>
    <circle cx="71" cy="36" r="2"/>
    <circle cx="94" cy="53" r="2"/>
    <circle cx="85" cy="86" r="2"/>
  </g>`,
  },
  GHS02: {
    title: 'GHS02 - Flame',
    svg: `  <g fill="#0f172a">
    <path d="M64,31 C68,42 61,48 64,56 C67,50 74,46 75,39 C81,47 83,56 79,64 C83,61 86,57 86,52 C91,62 88,79 75,85 C70,87 58,87 53,85 C39,79 38,61 46,50 C46,55 49,59 52,61 C49,50 54,39 64,31 Z"/>
    <path d="M64,58 C61,65 65,70 63,75 C67,72 70,69 70,64 C73,69 72,78 65,81 C59,81 55,75 57,68 C58,64 61,61 64,58 Z" fill="#ffffff"/>
    <rect x="44" y="88.5" width="40" height="3.8" rx="1.5"/>
  </g>`,
  },
  GHS03: {
    title: 'GHS03 - Flame Over Circle (Oxidizer)',
    svg: `  <g fill="#0f172a">
    <path d="M64,30 C68,39 62,44 65,51 C68,46 73,42 74,36 C80,43 81,52 77,58 C81,56 83,53 84,48 C87,55 85,63 79,67 L74,64 C75,58 72,53 69,51 C69,55 66,58 64,59 C61,58 58,54 58,50 C55,54 53,59 54,64 L49,67 C43,62 42,53 48,44 C48,49 51,52 53,54 C51,44 56,36 64,30 Z"/>
    <circle cx="64" cy="74" r="10.5" fill="none" stroke="#0f172a" stroke-width="4.5"/>
    <rect x="45" y="88.5" width="38" height="3.8" rx="1.5"/>
  </g>`,
  },
  GHS04: {
    title: 'GHS04 - Gas Cylinder',
    svg: `  <g fill="#0f172a" transform="rotate(45 64 64)">
    <rect x="54" y="45" width="20" height="44" rx="9"/>
    <rect x="54" y="76" width="20" height="13" rx="3"/>
    <rect x="60.5" y="37" width="7" height="10" rx="1.5"/>
    <rect x="56" y="33" width="16" height="4.5" rx="1.5"/>
    <rect x="62" y="30" width="4" height="4"/>
  </g>`,
  },
  GHS05: {
    title: 'GHS05 - Corrosion',
    svg: `  <g fill="#0f172a">
    <!-- Left test tube -->
    <g transform="rotate(-50 47 47)">
      <rect x="35" y="42" width="24" height="9" rx="4.5" fill="none" stroke="#0f172a" stroke-width="2.6"/>
      <path d="M36,44 L48,44 L48,50 L36,50 Z"/>
    </g>
    <!-- Right test tube -->
    <g transform="rotate(50 81 47)">
      <rect x="69" y="42" width="24" height="9" rx="4.5" fill="none" stroke="#0f172a" stroke-width="2.6"/>
      <path d="M80,44 L92,44 L92,50 L80,50 Z"/>
    </g>
    <!-- Droplets -->
    <path d="M47,58 C49,61 49,64 47,64 C45,64 45,61 47,58 Z"/>
    <path d="M47,66 C49,69 49,72 47,72 C45,72 45,69 47,66 Z"/>
    <path d="M81,58 C83,61 83,64 81,64 C79,64 79,61 81,58 Z"/>
    <path d="M81,66 C83,69 83,72 81,72 C79,72 79,69 81,66 Z"/>
    <!-- Corroded metal bar (left) -->
    <path d="M34,76 L43,76 C44,80 50,80 51,76 L60,76 L60,84 L34,84 Z"/>
    <!-- Corrosion rays on bar -->
    <line x1="42" y1="73" x2="39" y2="70" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="52" y1="73" x2="55" y2="70" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
    <!-- Corroded hand (right) -->
    <path d="M67,77 L77,77 C78,81 84,81 85,77 L93,77 C95,77 96,79 94,80 L89,80 L94,82 C96,83 95,85 93,85 L87,84 L91,86 C93,87 92,89 90,89 L84,87 L87,89 C88,90 87,92 85,91 L76,88 C72,87 69,85 67,85 Z"/>
    <line x1="76" y1="74" x2="73" y2="71" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="86" y1="74" x2="89" y2="71" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
  </g>`,
  },
  GHS06: {
    title: 'GHS06 - Skull and Crossbones',
    svg: `  <g>
    <!-- Crossbones -->
    <g stroke="#0f172a" stroke-width="5" stroke-linecap="round">
      <line x1="41" y1="84" x2="87" y2="62"/>
      <line x1="41" y1="62" x2="87" y2="84"/>
    </g>
    <g fill="#0f172a">
      <circle cx="40" cy="82" r="3.2"/><circle cx="42" cy="86" r="3.2"/>
      <circle cx="88" cy="60" r="3.2"/><circle cx="86" cy="64" r="3.2"/>
      <circle cx="40" cy="64" r="3.2"/><circle cx="42" cy="60" r="3.2"/>
      <circle cx="88" cy="86" r="3.2"/><circle cx="86" cy="82" r="3.2"/>
    </g>
    <!-- Skull -->
    <path d="M48,56 C48,43 80,43 80,56 C80,62 76,65 73,67 L73,75 L55,75 L55,67 C52,65 48,62 48,56 Z" fill="#ffffff" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>
    <!-- Eyes, nose, teeth -->
    <circle cx="57.5" cy="56.5" r="4.2" fill="#0f172a"/>
    <circle cx="70.5" cy="56.5" r="4.2" fill="#0f172a"/>
    <path d="M64,61 L61.5,66 L66.5,66 Z" fill="#0f172a"/>
    <line x1="59" y1="69" x2="59" y2="75" stroke="#0f172a" stroke-width="2"/>
    <line x1="64" y1="69" x2="64" y2="75" stroke="#0f172a" stroke-width="2"/>
    <line x1="69" y1="69" x2="69" y2="75" stroke="#0f172a" stroke-width="2"/>
    <line x1="55" y1="72" x2="73" y2="72" stroke="#0f172a" stroke-width="1.6"/>
  </g>`,
  },
  GHS07: {
    title: 'GHS07 - Exclamation Mark',
    svg: `  <g fill="#0f172a">
    <path d="M57.5,37 C57.5,33.5 70.5,33.5 70.5,37 L67.6,72.5 C67.6,74.8 60.4,74.8 60.4,72.5 Z"/>
    <circle cx="64" cy="84.5" r="5.8"/>
  </g>`,
  },
  GHS08: {
    title: 'GHS08 - Health Hazard',
    svg: `  <g>
    <!-- Human upper torso silhouette -->
    <circle cx="64" cy="45" r="9.5" fill="#0f172a"/>
    <path d="M40,86 C40,70 48,59 64,59 C80,59 88,70 88,86 Z" fill="#0f172a"/>
    <!-- White starburst on chest -->
    <polygon points="64,57 66.5,67 75,61 68.5,70 78,73 68,75 73,84 64,77 55,84 60,75 50,73 59.5,70 53,61 61.5,67" fill="#ffffff"/>
  </g>`,
  },
  GHS09: {
    title: 'GHS09 - Environment',
    svg: `  <g>
    <!-- Ground / water horizon -->
    <path d="M32,76 Q52,73 64,76 T96,76" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
    <!-- Dead tree (left) -->
    <g stroke="#0f172a" stroke-linecap="round" fill="none">
      <path d="M48,75 L48,50" stroke-width="4.2"/>
      <path d="M48,60 L38,49 M48,55 L58,45 M48,50 L43,39 M48,50 L53,39 M42,53 L36,53 M54,49 L60,49" stroke-width="2.3"/>
    </g>
    <!-- Dead fish (right) -->
    <g fill="#0f172a" transform="rotate(-12 77 73)">
      <path d="M62,73 C67,66 80,66 86,73 C80,80 67,80 62,73 Z"/>
      <polygon points="84,73 92,67 92,79"/>
      <polygon points="73,68 77,63 79,68"/>
      <circle cx="67.5" cy="72" r="2" fill="#ffffff"/>
    </g>
  </g>`,
  },
};

for (const [code, item] of Object.entries(GHS_PICTOGRAMS)) {
  writeFileSync(join(GHS_DIR, `${code}.svg`), wrapGhsSvg(item.title, item.svg), 'utf-8');
}

// ============================================================================
// 2. 2D CHEMICAL STRUCTURAL DIAGRAMS (280x200 SVG)
// ============================================================================

const CPK: Record<string, string> = {
  O: '#ef4444',
  N: '#3b82f6',
  Cl: '#16a34a',
  S: '#eab308',
  Na: '#8b5cf6',
  K: '#8b5cf6',
  Ca: '#8b5cf6',
  Mn: '#8b5cf6',
  C: '#334155',
  H: '#334155',
};

const BOND_COLOR = '#334155';

function wrap2dSvg(id: string, caption: string, body: string): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="200" viewBox="0 0 280 200" role="img" aria-label="${id} 2D structure">`,
    `  <rect x="2" y="2" width="276" height="196" rx="12" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1.5"/>`,
    `  <g font-family="Inter, 'Segoe UI', Arial, sans-serif">`,
    body,
    `    <text x="140" y="184" text-anchor="middle" font-size="11.5" font-weight="600" fill="#64748b">${caption}</text>`,
    `  </g>`,
    `</svg>`,
    ``,
  ].join('\n');
}

function bond(x1: number, y1: number, x2: number, y2: number, order: 1 | 2 = 1): string {
  if (order === 1) {
    return `    <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${BOND_COLOR}" stroke-width="2.2" stroke-linecap="round"/>`;
  }
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * 2.8;
  const ny = (dx / len) * 2.8;
  return [
    `    <line x1="${(x1 + nx).toFixed(1)}" y1="${(y1 + ny).toFixed(1)}" x2="${(x2 + nx).toFixed(1)}" y2="${(y2 + ny).toFixed(1)}" stroke="${BOND_COLOR}" stroke-width="2" stroke-linecap="round"/>`,
    `    <line x1="${(x1 - nx).toFixed(1)}" y1="${(y1 - ny).toFixed(1)}" x2="${(x2 - nx).toFixed(1)}" y2="${(y2 - ny).toFixed(1)}" stroke="${BOND_COLOR}" stroke-width="2" stroke-linecap="round"/>`,
  ].join('\n');
}

function atomLabel(
  x: number,
  y: number,
  text: string,
  color: string,
  opts?: { size?: number; halo?: boolean; sup?: string; sub?: string }
): string {
  const size = opts?.size ?? 16;
  const halo = opts?.halo ?? true;
  const parts: string[] = [];
  if (halo) {
    const w = Math.max(18, text.length * size * 0.68);
    parts.push(
      `    <rect x="${(x - w / 2).toFixed(1)}" y="${(y - size * 0.68).toFixed(1)}" width="${w.toFixed(1)}" height="${(size * 1.15).toFixed(1)}" rx="4" fill="#f8fafc"/>`
    );
  }
  let tspan = text;
  if (opts?.sub) {
    tspan += `<tspan dy="4" font-size="${Math.round(size * 0.7)}">${opts.sub}</tspan><tspan dy="-4"> </tspan>`;
  }
  if (opts?.sup) {
    tspan += `<tspan dy="-6" font-size="${Math.round(size * 0.7)}">${opts.sup}</tspan>`;
  }
  parts.push(
    `    <text x="${x.toFixed(1)}" y="${(y + size * 0.35).toFixed(1)}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${color}">${tspan}</text>`
  );
  return parts.join('\n');
}

function bracket(x: number, yTop: number, yBot: number, side: 'left' | 'right', cap = 7): string {
  const dx = side === 'left' ? cap : -cap;
  return `    <polyline points="${x + dx},${yTop} ${x},${yTop} ${x},${yBot} ${x + dx},${yBot}" fill="none" stroke="${BOND_COLOR}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function benzenePolygon(cx: number, cy: number, r: number, startDeg = -90): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 6; i++) {
    const a = ((startDeg + i * 60) * Math.PI) / 180;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

function drawBenzene(cx: number, cy: number, r: number): string {
  const pts = benzenePolygon(cx, cy, r);
  const lines: string[] = [];
  for (let i = 0; i < 6; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % 6];
    lines.push(bond(x1, y1, x2, y2, 1));
    if (i % 2 === 0) {
      // Inner double bond line
      const ix1 = cx + (x1 - cx) * 0.82;
      const iy1 = cy + (y1 - cy) * 0.82;
      const ix2 = cx + (x2 - cx) * 0.82;
      const iy2 = cy + (y2 - cy) * 0.82;
      lines.push(
        `    <line x1="${ix1.toFixed(1)}" y1="${iy1.toFixed(1)}" x2="${ix2.toFixed(1)}" y2="${iy2.toFixed(1)}" stroke="${BOND_COLOR}" stroke-width="2" stroke-linecap="round"/>`
      );
    }
  }
  return lines.join('\n');
}

const STRUCTURES_2D: Record<string, { caption: string; body: string }> = {
  naoh: {
    caption: 'NaOH — Sodium Hydroxide',
    body: [
      bracket(48, 66, 114, 'left'),
      atomLabel(74, 90, 'Na', CPK.Na, { size: 18, halo: false }),
      bracket(100, 66, 114, 'right'),
      atomLabel(110, 72, '+', BOND_COLOR, { size: 14, halo: false }),
      bracket(136, 66, 114, 'left'),
      bond(162, 90, 200, 90, 1),
      atomLabel(157, 90, 'O', CPK.O, { size: 18 }),
      atomLabel(207, 90, 'H', CPK.H, { size: 18 }),
      bracket(224, 66, 114, 'right'),
      atomLabel(234, 72, '−', BOND_COLOR, { size: 15, halo: false }),
    ].join('\n'),
  },
  h2so4: {
    caption: 'H₂SO₄ — Sulfuric Acid',
    body: [
      bond(140, 90, 140, 44, 2),
      bond(140, 90, 140, 136, 2),
      bond(140, 90, 88, 90, 1),
      bond(140, 90, 192, 90, 1),
      atomLabel(140, 90, 'S', CPK.S, { size: 18 }),
      atomLabel(140, 38, 'O', CPK.O, { size: 17 }),
      atomLabel(140, 142, 'O', CPK.O, { size: 17 }),
      atomLabel(82, 90, 'O', CPK.O, { size: 17 }),
      atomLabel(63, 90, 'H', CPK.H, { size: 17, halo: false }),
      atomLabel(198, 90, 'O', CPK.O, { size: 17 }),
      atomLabel(217, 90, 'H', CPK.H, { size: 17, halo: false }),
    ].join('\n'),
  },
  hcl: {
    caption: 'HCl — Hydrochloric Acid',
    body: [
      bond(106, 90, 174, 90, 1),
      atomLabel(98, 90, 'H', CPK.H, { size: 20 }),
      atomLabel(184, 90, 'Cl', CPK.Cl, { size: 20 }),
    ].join('\n'),
  },
  hno3: {
    caption: 'HNO₃ — Nitric Acid',
    body: [
      bond(140, 92, 182, 62, 2),
      bond(140, 92, 182, 122, 1),
      bond(140, 92, 92, 92, 1),
      atomLabel(140, 92, 'N', CPK.N, { size: 18, sup: '+' }),
      atomLabel(190, 56, 'O', CPK.O, { size: 17 }),
      atomLabel(192, 126, 'O', CPK.O, { size: 17, sup: '−' }),
      atomLabel(84, 92, 'O', CPK.O, { size: 17 }),
      atomLabel(64, 92, 'H', CPK.H, { size: 17, halo: false }),
    ].join('\n'),
  },
  nh4oh: {
    caption: 'NH₃ · H₂O ⇌ [NH₄]⁺ [OH]⁻',
    body: [
      bracket(36, 54, 126, 'left'),
      bond(84, 90, 84, 58, 1),
      bond(84, 90, 84, 122, 1),
      bond(84, 90, 52, 90, 1),
      bond(84, 90, 116, 90, 1),
      atomLabel(84, 90, 'N', CPK.N, { size: 17 }),
      atomLabel(84, 52, 'H', CPK.H, { size: 14 }),
      atomLabel(84, 127, 'H', CPK.H, { size: 14 }),
      atomLabel(46, 90, 'H', CPK.H, { size: 14 }),
      atomLabel(122, 90, 'H', CPK.H, { size: 14 }),
      bracket(136, 54, 126, 'right'),
      atomLabel(146, 60, '+', BOND_COLOR, { size: 14, halo: false }),
      bracket(166, 66, 114, 'left'),
      bond(192, 90, 224, 90, 1),
      atomLabel(186, 90, 'O', CPK.O, { size: 17 }),
      atomLabel(230, 90, 'H', CPK.H, { size: 17 }),
      bracket(244, 66, 114, 'right'),
      atomLabel(254, 72, '−', BOND_COLOR, { size: 15, halo: false }),
    ].join('\n'),
  },
  h2o2: {
    caption: 'H₂O₂ — Hydrogen Peroxide',
    body: [
      bond(64, 112, 110, 74, 1),
      bond(110, 74, 170, 106, 1),
      bond(170, 106, 216, 68, 1),
      atomLabel(58, 116, 'H', CPK.H, { size: 18 }),
      atomLabel(110, 74, 'O', CPK.O, { size: 18 }),
      atomLabel(170, 106, 'O', CPK.O, { size: 18 }),
      atomLabel(222, 64, 'H', CPK.H, { size: 18 }),
    ].join('\n'),
  },
  naocl: {
    caption: 'NaOCl — Sodium Hypochlorite',
    body: [
      bracket(40, 66, 114, 'left'),
      atomLabel(66, 90, 'Na', CPK.Na, { size: 18, halo: false }),
      bracket(92, 66, 114, 'right'),
      atomLabel(102, 72, '+', BOND_COLOR, { size: 14, halo: false }),
      bracket(126, 66, 114, 'left'),
      bond(154, 90, 204, 90, 1),
      atomLabel(148, 90, 'O', CPK.O, { size: 18 }),
      atomLabel(212, 90, 'Cl', CPK.Cl, { size: 18 }),
      bracket(232, 66, 114, 'right'),
      atomLabel(242, 72, '−', BOND_COLOR, { size: 15, halo: false }),
    ].join('\n'),
  },
  methanol: {
    caption: 'CH₃OH — Methanol',
    body: [
      bond(96, 92, 168, 92, 1),
      atomLabel(82, 92, 'H₃C', CPK.C, { size: 17 }),
      atomLabel(176, 92, 'O', CPK.O, { size: 18 }),
      atomLabel(195, 92, 'H', CPK.H, { size: 18, halo: false }),
    ].join('\n'),
  },
  ethanol: {
    caption: 'CH₃CH₂OH — Ethanol',
    body: [
      bond(74, 108, 128, 76, 1),
      bond(128, 76, 182, 108, 1),
      atomLabel(64, 114, 'H₃C', CPK.C, { size: 15 }),
      atomLabel(188, 112, 'O', CPK.O, { size: 17 }),
      atomLabel(207, 112, 'H', CPK.H, { size: 17, halo: false }),
    ].join('\n'),
  },
  isopropanol: {
    caption: '(CH₃)₂CHOH — Isopropanol',
    body: [
      bond(84, 116, 140, 84, 1),
      bond(140, 84, 196, 116, 1),
      bond(140, 84, 140, 42, 1),
      atomLabel(140, 36, 'O', CPK.O, { size: 17 }),
      atomLabel(158, 36, 'H', CPK.H, { size: 17, halo: false }),
      atomLabel(74, 122, 'H₃C', CPK.C, { size: 14 }),
      atomLabel(208, 122, 'CH₃', CPK.C, { size: 14 }),
    ].join('\n'),
  },
  acetone: {
    caption: '(CH₃)₂C=O — Acetone',
    body: [
      bond(84, 120, 140, 88, 1),
      bond(140, 88, 196, 120, 1),
      bond(140, 88, 140, 42, 2),
      atomLabel(140, 36, 'O', CPK.O, { size: 18 }),
      atomLabel(74, 126, 'H₃C', CPK.C, { size: 14 }),
      atomLabel(208, 126, 'CH₃', CPK.C, { size: 14 }),
    ].join('\n'),
  },
  toluene: {
    caption: 'C₆H₅CH₃ — Toluene',
    body: [
      drawBenzene(126, 94, 42),
      bond(162.4, 73, 198, 52, 1),
      atomLabel(212, 48, 'CH₃', CPK.C, { size: 15 }),
    ].join('\n'),
  },
  xylene: {
    caption: 'C₆H₄(CH₃)₂ — Xylene (o-isomer)',
    body: [
      drawBenzene(122, 94, 42),
      bond(122, 52, 122, 26, 1),
      bond(158.4, 73, 192, 54, 1),
      atomLabel(122, 20, 'CH₃', CPK.C, { size: 14 }),
      atomLabel(206, 48, 'CH₃', CPK.C, { size: 14 }),
    ].join('\n'),
  },
  mek: {
    caption: 'CH₃COC₂H₅ — Methyl Ethyl Ketone (MEK)',
    body: [
      bond(64, 118, 114, 88, 1),
      bond(114, 88, 114, 44, 2),
      bond(114, 88, 164, 118, 1),
      bond(164, 118, 214, 88, 1),
      atomLabel(114, 38, 'O', CPK.O, { size: 17 }),
      atomLabel(54, 124, 'H₃C', CPK.C, { size: 13 }),
      atomLabel(226, 84, 'CH₃', CPK.C, { size: 13 }),
    ].join('\n'),
  },
  phenol: {
    caption: 'C₆H₅OH — Phenol',
    body: [
      drawBenzene(124, 94, 42),
      bond(160.4, 73, 196, 52, 1),
      atomLabel(204, 48, 'O', CPK.O, { size: 17 }),
      atomLabel(222, 48, 'H', CPK.H, { size: 17, halo: false }),
    ].join('\n'),
  },
  formaldehyde: {
    caption: 'HCHO — Formaldehyde',
    body: [
      bond(140, 96, 140, 48, 2),
      bond(140, 96, 94, 124, 1),
      bond(140, 96, 186, 124, 1),
      atomLabel(140, 96, 'C', CPK.C, { size: 18 }),
      atomLabel(140, 42, 'O', CPK.O, { size: 18 }),
      atomLabel(88, 128, 'H', CPK.H, { size: 18 }),
      atomLabel(192, 128, 'H', CPK.H, { size: 18 }),
    ].join('\n'),
  },
  kmno4: {
    caption: 'KMnO₄ — Potassium Permanganate',
    body: [
      bracket(36, 66, 114, 'left'),
      atomLabel(58, 90, 'K', CPK.K, { size: 18, halo: false }),
      bracket(80, 66, 114, 'right'),
      atomLabel(90, 72, '+', BOND_COLOR, { size: 14, halo: false }),
      bracket(114, 40, 142, 'left'),
      bond(178, 90, 178, 46, 2),
      bond(178, 90, 178, 134, 2),
      bond(178, 90, 134, 90, 2),
      bond(178, 90, 222, 90, 1),
      atomLabel(178, 90, 'Mn', CPK.Mn, { size: 16 }),
      atomLabel(178, 40, 'O', CPK.O, { size: 16 }),
      atomLabel(178, 140, 'O', CPK.O, { size: 16 }),
      atomLabel(128, 90, 'O', CPK.O, { size: 16 }),
      atomLabel(228, 90, 'O', CPK.O, { size: 16, sup: '−' }),
      bracket(246, 40, 142, 'right'),
      atomLabel(256, 46, '−', BOND_COLOR, { size: 15, halo: false }),
    ].join('\n'),
  },
  na2co3: {
    caption: 'Na₂CO₃ — Sodium Carbonate',
    body: [
      atomLabel(36, 90, '2', BOND_COLOR, { size: 17, halo: false }),
      bracket(48, 66, 114, 'left'),
      atomLabel(72, 90, 'Na', CPK.Na, { size: 17, halo: false }),
      bracket(96, 66, 114, 'right'),
      atomLabel(106, 72, '+', BOND_COLOR, { size: 14, halo: false }),
      bracket(126, 42, 138, 'left'),
      bond(180, 92, 180, 48, 2),
      bond(180, 92, 142, 118, 1),
      bond(180, 92, 218, 118, 1),
      atomLabel(180, 92, 'C', CPK.C, { size: 17 }),
      atomLabel(180, 42, 'O', CPK.O, { size: 16 }),
      atomLabel(138, 122, 'O', CPK.O, { size: 16, sup: '−' }),
      atomLabel(222, 122, 'O', CPK.O, { size: 16, sup: '−' }),
      bracket(240, 42, 138, 'right'),
      atomLabel(254, 48, '2−', BOND_COLOR, { size: 13, halo: false }),
    ].join('\n'),
  },
  caco3: {
    caption: 'CaCO₃ — Calcium Carbonate',
    body: [
      bracket(38, 66, 114, 'left'),
      atomLabel(62, 90, 'Ca', CPK.Ca, { size: 17, halo: false }),
      bracket(86, 66, 114, 'right'),
      atomLabel(100, 72, '2+', BOND_COLOR, { size: 13, halo: false }),
      bracket(124, 42, 138, 'left'),
      bond(180, 92, 180, 48, 2),
      bond(180, 92, 142, 118, 1),
      bond(180, 92, 218, 118, 1),
      atomLabel(180, 92, 'C', CPK.C, { size: 17 }),
      atomLabel(180, 42, 'O', CPK.O, { size: 16 }),
      atomLabel(138, 122, 'O', CPK.O, { size: 16, sup: '−' }),
      atomLabel(222, 122, 'O', CPK.O, { size: 16, sup: '−' }),
      bracket(240, 42, 138, 'right'),
      atomLabel(254, 48, '2−', BOND_COLOR, { size: 13, halo: false }),
    ].join('\n'),
  },
  'acetic-acid': {
    caption: 'CH₃COOH — Acetic Acid',
    body: [
      bond(96, 98, 148, 98, 1),
      bond(148, 98, 148, 50, 2),
      bond(148, 98, 196, 124, 1),
      atomLabel(80, 98, 'H₃C', CPK.C, { size: 16 }),
      atomLabel(148, 98, 'C', CPK.C, { size: 17 }),
      atomLabel(148, 44, 'O', CPK.O, { size: 17 }),
      atomLabel(204, 128, 'O', CPK.O, { size: 17 }),
      atomLabel(222, 128, 'H', CPK.H, { size: 17, halo: false }),
    ].join('\n'),
  },
};

for (const [id, item] of Object.entries(STRUCTURES_2D)) {
  writeFileSync(join(SVG2D_DIR, `${id}.svg`), wrap2dSvg(id, item.caption, item.body), 'utf-8');
}

// ============================================================================
// 3. 3D MOLECULAR STRUCTURES (MDL Molfile V2000 .sdf)
// ============================================================================

type Vec3 = [number, number, number];
interface Atom3D {
  elem: string;
  pos: Vec3;
}
interface Bond3D {
  a1: number; // 1-based
  a2: number; // 1-based
  order: 1 | 2 | 3;
}

function vAdd(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function vSub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function vScale(a: Vec3, s: number): Vec3 {
  return [a[0] * s, a[1] * s, a[2] * s];
}
function vDot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function vCross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function vNorm(a: Vec3): Vec3 {
  const len = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / len, a[1] / len, a[2] / len];
}
function rotateAroundAxis(v: Vec3, axis: Vec3, angleRad: number): Vec3 {
  const k = vNorm(axis);
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return vAdd(
    vAdd(vScale(v, c), vScale(vCross(k, v), s)),
    vScale(k, vDot(k, v) * (1 - c))
  );
}

function perpUnit(u: Vec3): Vec3 {
  const ref: Vec3 = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  return vNorm(vCross(u, ref));
}

/**
 * Given an existing bond vector from `center` toward `neighbor`,
 * compute 3 tetrahedral substituent positions around `center` at bond length `len`.
 */
function placeTetrahedral3(center: Vec3, neighborPos: Vec3, len = 1.09, phaseDeg = 0): [Vec3, Vec3, Vec3] {
  const axis = vNorm(vSub(neighborPos, center));
  const back = vScale(axis, -1);
  const p = perpUnit(axis);
  // Tetrahedral angle from axis = 109.4712° => angle from `back` = 70.5288°
  const theta = (70.5288 * Math.PI) / 180;
  const dirs = [0, 120, 240].map((deg) => {
    const phi = ((deg + phaseDeg) * Math.PI) / 180;
    const radial = rotateAroundAxis(p, axis, phi);
    const dir = vAdd(vScale(back, Math.cos(theta)), vScale(radial, Math.sin(theta)));
    return vAdd(center, vScale(dir, len));
  });
  return [dirs[0], dirs[1], dirs[2]];
}

class MolBuilder {
  atoms: Atom3D[] = [];
  bonds: Bond3D[] = [];

  addAtom(elem: string, pos: Vec3): number {
    this.atoms.push({ elem, pos });
    return this.atoms.length; // 1-based
  }

  addBond(a1: number, a2: number, order: 1 | 2 | 3 = 1): void {
    this.bonds.push({ a1, a2, order });
  }

  addMethyl(cIdx: number, attachedIdx: number, chLen = 1.09, phaseDeg = 0): void {
    const cPos = this.atoms[cIdx - 1].pos;
    const nPos = this.atoms[attachedIdx - 1].pos;
    const [h1, h2, h3] = placeTetrahedral3(cPos, nPos, chLen, phaseDeg);
    this.addBond(cIdx, this.addAtom('H', h1), 1);
    this.addBond(cIdx, this.addAtom('H', h2), 1);
    this.addBond(cIdx, this.addAtom('H', h3), 1);
  }

  toSdf(name: string): string {
    const fmtCoord = (v: number): string => {
      const clean = Math.abs(v) < 1e-6 ? 0 : v;
      return clean.toFixed(4).padStart(10, ' ');
    };
    const countsLine = `${String(this.atoms.length).padStart(3, ' ')}${String(this.bonds.length).padStart(3, ' ')}  0  0  0  0  0  0  0  0999 V2000`;
    const atomLines = this.atoms.map(
      (a) =>
        `${fmtCoord(a.pos[0])}${fmtCoord(a.pos[1])}${fmtCoord(a.pos[2])} ${a.elem.padEnd(3, ' ')} 0  0  0  0  0  0  0  0  0  0  0  0`
    );
    const bondLines = this.bonds.map(
      (b) => `${String(b.a1).padStart(3, ' ')}${String(b.a2).padStart(3, ' ')}${String(b.order).padStart(3, ' ')}  0  0  0  0`
    );
    return [
      name,
      '  ChemSafetyLab3D',
      '',
      countsLine,
      ...atomLines,
      ...bondLines,
      'M  END',
      '$$$$',
      '',
    ].join('\n');
  }
}

function build3dStructures(): Record<string, string> {
  const out: Record<string, string> = {};

  // 1. naoh: Na+ ion + O-H-
  {
    const m = new MolBuilder();
    m.addAtom('Na', [-2.3, 0, 0]);
    const o = m.addAtom('O', [0, 0, 0]);
    const h = m.addAtom('H', [0.96, 0, 0]);
    m.addBond(o, h, 1);
    out['naoh'] = m.toSdf('naoh');
  }

  // 2. h2so4: Tetrahedral S with two =O (1.42 A) and two -OH (1.57 A)
  {
    const m = new MolBuilder();
    const s = m.addAtom('S', [0, 0, 0]);
    // Tetrahedral unit vectors (C2v symmetry)
    const u1 = vNorm([0, Math.sqrt(2), 1]);
    const u2 = vNorm([0, -Math.sqrt(2), 1]);
    const u3 = vNorm([Math.sqrt(2), 0, -1]);
    const u4 = vNorm([-Math.sqrt(2), 0, -1]);
    const o1 = m.addAtom('O', vScale(u1, 1.42));
    const o2 = m.addAtom('O', vScale(u2, 1.42));
    const o3Pos = vScale(u3, 1.57);
    const o4Pos = vScale(u4, 1.57);
    const o3 = m.addAtom('O', o3Pos);
    const o4 = m.addAtom('O', o4Pos);
    // O-H bent ~108 deg from S-O
    const h3Dir = vNorm(rotateAroundAxis(vScale(u3, -1), [0, 1, 0], (-72 * Math.PI) / 180));
    const h4Dir = vNorm(rotateAroundAxis(vScale(u4, -1), [0, 1, 0], (-72 * Math.PI) / 180));
    const h3 = m.addAtom('H', vAdd(o3Pos, vScale(h3Dir, 0.97)));
    const h4 = m.addAtom('H', vAdd(o4Pos, vScale(h4Dir, 0.97)));
    m.addBond(s, o1, 2);
    m.addBond(s, o2, 2);
    m.addBond(s, o3, 1);
    m.addBond(s, o4, 1);
    m.addBond(o3, h3, 1);
    m.addBond(o4, h4, 1);
    out['h2so4'] = m.toSdf('h2so4');
  }

  // 3. hcl: linear H-Cl (1.27 A)
  {
    const m = new MolBuilder();
    const cl = m.addAtom('Cl', [0, 0, 0]);
    const h = m.addAtom('H', [1.27, 0, 0]);
    m.addBond(cl, h, 1);
    out['hcl'] = m.toSdf('hcl');
  }

  // 4. hno3: planar trigonal N with =O, -O, -OH
  {
    const m = new MolBuilder();
    const n = m.addAtom('N', [0, 0, 0]);
    const o1 = m.addAtom('O', [1.21 * Math.cos(Math.PI / 3), 1.21 * Math.sin(Math.PI / 3), 0]);
    const o2 = m.addAtom('O', [1.21 * Math.cos(-Math.PI / 3), 1.21 * Math.sin(-Math.PI / 3), 0]);
    const o3 = m.addAtom('O', [-1.41, 0, 0]);
    const h = m.addAtom('H', [-1.41 - 0.96 * Math.cos((78 * Math.PI) / 180), 0.96 * Math.sin((78 * Math.PI) / 180), 0]);
    m.addBond(n, o1, 2);
    m.addBond(n, o2, 1);
    m.addBond(n, o3, 1);
    m.addBond(o3, h, 1);
    out['hno3'] = m.toSdf('hno3');
  }

  // 5. nh4oh: NH3 pyramidal + H2O bent
  {
    const m = new MolBuilder();
    const nPos: Vec3 = [-1.45, 0, 0];
    const n = m.addAtom('N', nPos);
    const [nh1, nh2, nh3] = placeTetrahedral3(nPos, [1.4, 0, 0], 1.01, 0);
    m.addBond(n, m.addAtom('H', nh1), 1);
    m.addBond(n, m.addAtom('H', nh2), 1);
    m.addBond(n, m.addAtom('H', nh3), 1);

    const oPos: Vec3 = [1.4, 0, 0];
    const o = m.addAtom('O', oPos);
    const h4 = m.addAtom('H', [0.44, 0.04, 0]); // H-bonded toward N
    const angle = (104.5 * Math.PI) / 180;
    const h5 = m.addAtom('H', [1.4 - 0.96 * Math.cos(angle), 0.96 * Math.sin(angle), 0]);
    m.addBond(o, h4, 1);
    m.addBond(o, h5, 1);
    out['nh4oh'] = m.toSdf('nh4oh');
  }

  // 6. h2o2: non-planar dihedral ~111.5 deg, O-O = 1.47 A, O-H = 0.97 A
  {
    const m = new MolBuilder();
    const o1Pos: Vec3 = [-0.735, 0, 0];
    const o2Pos: Vec3 = [0.735, 0, 0];
    const o1 = m.addAtom('O', o1Pos);
    const o2 = m.addAtom('O', o2Pos);
    const bend = (94.8 * Math.PI) / 180;
    const h1Vec: Vec3 = [0.97 * Math.cos(bend), 0.97 * Math.sin(bend), 0];
    const h2Base: Vec3 = [-0.97 * Math.cos(bend), 0.97 * Math.sin(bend), 0];
    const h2Vec = rotateAroundAxis(h2Base, [1, 0, 0], (111.5 * Math.PI) / 180);
    const h1 = m.addAtom('H', vAdd(o1Pos, h1Vec));
    const h2 = m.addAtom('H', vAdd(o2Pos, h2Vec));
    m.addBond(o1, o2, 1);
    m.addBond(o1, h1, 1);
    m.addBond(o2, h2, 1);
    out['h2o2'] = m.toSdf('h2o2');
  }

  // 7. naocl: Na+ + O-Cl-
  {
    const m = new MolBuilder();
    m.addAtom('Na', [-2.3, 0, 0]);
    const o = m.addAtom('O', [0, 0, 0]);
    const cl = m.addAtom('Cl', [1.69, 0, 0]);
    m.addBond(o, cl, 1);
    out['naocl'] = m.toSdf('naocl');
  }

  // 8. methanol: CH3OH
  {
    const m = new MolBuilder();
    const c = m.addAtom('C', [0, 0, 0]);
    const oPos: Vec3 = [1.43, 0, 0];
    const o = m.addAtom('O', oPos);
    const coh = ((180 - 108.5) * Math.PI) / 180;
    const ho = m.addAtom('H', [1.43 + 0.96 * Math.cos(coh), 0.96 * Math.sin(coh), 0]);
    m.addBond(c, o, 1);
    m.addBond(o, ho, 1);
    m.addMethyl(c, o, 1.09, 60);
    out['methanol'] = m.toSdf('methanol');
  }

  // 9. ethanol: CH3-CH2-OH
  {
    const m = new MolBuilder();
    const c1Pos: Vec3 = [-1.24, -0.25, 0];
    const c2Pos: Vec3 = [0.18, 0.31, 0];
    const c1 = m.addAtom('C', c1Pos);
    const c2 = m.addAtom('C', c2Pos);
    const c12 = vNorm(vSub(c2Pos, c1Pos));
    const oDir = rotateAroundAxis(c12, [0, 0, 1], (-70.5 * Math.PI) / 180);
    const oPos = vAdd(c2Pos, vScale(oDir, 1.43));
    const o = m.addAtom('O', oPos);
    const ohDir = rotateAroundAxis(oDir, [0, 0, 1], (71.5 * Math.PI) / 180);
    const ho = m.addAtom('H', vAdd(oPos, vScale(ohDir, 0.96)));
    m.addBond(c1, c2, 1);
    m.addBond(c2, o, 1);
    m.addBond(o, ho, 1);
    m.addMethyl(c1, c2, 1.09, 0);
    // 2 hydrogens on C2 (tetrahedral bisecting C1-C2 and C2-O)
    const bisector = vNorm(vAdd(vNorm(vSub(c1Pos, c2Pos)), vNorm(vSub(oPos, c2Pos))));
    const outPlane = vNorm(vCross(vSub(c1Pos, c2Pos), vSub(oPos, c2Pos)));
    const hAngle = (54.75 * Math.PI) / 180;
    const h2a = vAdd(c2Pos, vScale(vAdd(vScale(bisector, -Math.cos(hAngle)), vScale(outPlane, Math.sin(hAngle))), 1.09));
    const h2b = vAdd(c2Pos, vScale(vAdd(vScale(bisector, -Math.cos(hAngle)), vScale(outPlane, -Math.sin(hAngle))), 1.09));
    m.addBond(c2, m.addAtom('H', h2a), 1);
    m.addBond(c2, m.addAtom('H', h2b), 1);
    out['ethanol'] = m.toSdf('ethanol');
  }

  // 10. isopropanol: CH3-CH(OH)-CH3
  {
    const m = new MolBuilder();
    const c2Pos: Vec3 = [0, 0, 0];
    const c2 = m.addAtom('C', c2Pos);
    const oPos: Vec3 = [0, 1.43, 0];
    const o = m.addAtom('O', oPos);
    const [c1DirPos, c3DirPos, h2Pos] = placeTetrahedral3(c2Pos, oPos, 1.52, 0);
    const c1 = m.addAtom('C', c1DirPos);
    const c3 = m.addAtom('C', c3DirPos);
    // Shorten C2-H bond to 1.09 A
    const h2Unit = vNorm(vSub(h2Pos, c2Pos));
    const h2 = m.addAtom('H', vAdd(c2Pos, vScale(h2Unit, 1.09)));
    const coh = (71.5 * Math.PI) / 180;
    const ho = m.addAtom('H', [0.96 * Math.sin(coh), 1.43 + 0.96 * Math.cos(coh), 0]);
    m.addBond(c2, o, 1);
    m.addBond(o, ho, 1);
    m.addBond(c2, c1, 1);
    m.addBond(c2, c3, 1);
    m.addBond(c2, h2, 1);
    m.addMethyl(c1, c2, 1.09, 60);
    m.addMethyl(c3, c2, 1.09, 60);
    out['isopropanol'] = m.toSdf('isopropanol');
  }

  // 11. acetone: planar sp2 C(=O) with two CH3
  {
    const m = new MolBuilder();
    const c2 = m.addAtom('C', [0, 0, 0]);
    const o = m.addAtom('O', [0, 1.22, 0]);
    const c1 = m.addAtom('C', [-1.51 * Math.cos(Math.PI / 6), -1.51 * Math.sin(Math.PI / 6), 0]);
    const c3 = m.addAtom('C', [1.51 * Math.cos(Math.PI / 6), -1.51 * Math.sin(Math.PI / 6), 0]);
    m.addBond(c2, o, 2);
    m.addBond(c2, c1, 1);
    m.addBond(c2, c3, 1);
    m.addMethyl(c1, c2, 1.09, 30);
    m.addMethyl(c3, c2, 1.09, 30);
    out['acetone'] = m.toSdf('acetone');
  }

  // Helper for planar hexagonal benzene (r = 1.39 A)
  const addBenzeneRing = (m: MolBuilder): number[] => {
    const cIdx: number[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      cIdx.push(m.addAtom('C', [1.39 * Math.cos(a), 1.39 * Math.sin(a), 0]));
    }
    for (let i = 0; i < 6; i++) {
      m.addBond(cIdx[i], cIdx[(i + 1) % 6], i % 2 === 0 ? 2 : 1);
    }
    return cIdx;
  };

  // 12. toluene: benzene + CH3 at C1
  {
    const m = new MolBuilder();
    const ring = addBenzeneRing(m);
    const ch3 = m.addAtom('C', [1.39 + 1.51, 0, 0]);
    m.addBond(ring[0], ch3, 1);
    m.addMethyl(ch3, ring[0], 1.09, 30);
    for (let i = 1; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const h = m.addAtom('H', [2.48 * Math.cos(a), 2.48 * Math.sin(a), 0]);
      m.addBond(ring[i], h, 1);
    }
    out['toluene'] = m.toSdf('toluene');
  }

  // 13. xylene (o-xylene): benzene + CH3 at C1 and C2
  {
    const m = new MolBuilder();
    const ring = addBenzeneRing(m);
    const cM1 = m.addAtom('C', [2.9, 0, 0]);
    const cM2 = m.addAtom('C', [2.9 * Math.cos(Math.PI / 3), 2.9 * Math.sin(Math.PI / 3), 0]);
    m.addBond(ring[0], cM1, 1);
    m.addBond(ring[1], cM2, 1);
    m.addMethyl(cM1, ring[0], 1.09, 0);
    m.addMethyl(cM2, ring[1], 1.09, 60);
    for (let i = 2; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const h = m.addAtom('H', [2.48 * Math.cos(a), 2.48 * Math.sin(a), 0]);
      m.addBond(ring[i], h, 1);
    }
    out['xylene'] = m.toSdf('xylene');
  }

  // 14. mek: CH3-C(=O)-CH2-CH3
  {
    const m = new MolBuilder();
    const c2Pos: Vec3 = [0, 0, 0];
    const c2 = m.addAtom('C', c2Pos);
    const o = m.addAtom('O', [0, 1.22, 0]);
    const c1Pos: Vec3 = [-1.51 * Math.cos(Math.PI / 6), -1.51 * Math.sin(Math.PI / 6), 0];
    const c3Pos: Vec3 = [1.51 * Math.cos(Math.PI / 6), -1.51 * Math.sin(Math.PI / 6), 0];
    const c1 = m.addAtom('C', c1Pos);
    const c3 = m.addAtom('C', c3Pos);
    const c23Dir = vNorm(vSub(c3Pos, c2Pos));
    const c4Dir = rotateAroundAxis(c23Dir, [0, 0, 1], (70.5 * Math.PI) / 180);
    const c4Pos = vAdd(c3Pos, vScale(c4Dir, 1.53));
    const c4 = m.addAtom('C', c4Pos);
    m.addBond(c2, o, 2);
    m.addBond(c2, c1, 1);
    m.addBond(c2, c3, 1);
    m.addBond(c3, c4, 1);
    m.addMethyl(c1, c2, 1.09, 30);
    m.addMethyl(c4, c3, 1.09, 60);
    // 2 H on C3
    const bis = vNorm(vAdd(vNorm(vSub(c2Pos, c3Pos)), vNorm(vSub(c4Pos, c3Pos))));
    const outP = vNorm(vCross(vSub(c2Pos, c3Pos), vSub(c4Pos, c3Pos)));
    const ha = (54.75 * Math.PI) / 180;
    m.addBond(c3, m.addAtom('H', vAdd(c3Pos, vScale(vAdd(vScale(bis, -Math.cos(ha)), vScale(outP, Math.sin(ha))), 1.09))), 1);
    m.addBond(c3, m.addAtom('H', vAdd(c3Pos, vScale(vAdd(vScale(bis, -Math.cos(ha)), vScale(outP, -Math.sin(ha))), 1.09))), 1);
    out['mek'] = m.toSdf('mek');
  }

  // 15. phenol: benzene + OH
  {
    const m = new MolBuilder();
    const ring = addBenzeneRing(m);
    const o = m.addAtom('O', [1.39 + 1.36, 0, 0]);
    const h = m.addAtom('H', [2.75 + 0.96 * Math.cos((71 * Math.PI) / 180), 0.96 * Math.sin((71 * Math.PI) / 180), 0]);
    m.addBond(ring[0], o, 1);
    m.addBond(o, h, 1);
    for (let i = 1; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      m.addBond(ring[i], m.addAtom('H', [2.48 * Math.cos(a), 2.48 * Math.sin(a), 0]), 1);
    }
    out['phenol'] = m.toSdf('phenol');
  }

  // 16. formaldehyde: planar sp2 H2C=O
  {
    const m = new MolBuilder();
    const c = m.addAtom('C', [0, 0, 0]);
    const o = m.addAtom('O', [0, 1.21, 0]);
    const h1 = m.addAtom('H', [-1.1 * Math.sin(Math.PI / 3), -1.1 * Math.cos(Math.PI / 3), 0]);
    const h2 = m.addAtom('H', [1.1 * Math.sin(Math.PI / 3), -1.1 * Math.cos(Math.PI / 3), 0]);
    m.addBond(c, o, 2);
    m.addBond(c, h1, 1);
    m.addBond(c, h2, 1);
    out['formaldehyde'] = m.toSdf('formaldehyde');
  }

  // 17. kmno4: tetrahedral MnO4- with K+ counterion
  {
    const m = new MolBuilder();
    m.addAtom('K', [-3.1, 0, 0]);
    const mn = m.addAtom('Mn', [0, 0, 0]);
    const tet: Vec3[] = [
      vNorm([1, 1, 1]),
      vNorm([1, -1, -1]),
      vNorm([-1, 1, -1]),
      vNorm([-1, -1, 1]),
    ];
    tet.forEach((u, idx) => {
      const o = m.addAtom('O', vScale(u, 1.63));
      m.addBond(mn, o, idx < 3 ? 2 : 1);
    });
    out['kmno4'] = m.toSdf('kmno4');
  }

  // 18. na2co3: trigonal planar CO3(2-) + two Na+ counterions
  {
    const m = new MolBuilder();
    const c = m.addAtom('C', [0, 0, 0]);
    const o1 = m.addAtom('O', [0, 1.29, 0]);
    const o2 = m.addAtom('O', [-1.29 * Math.sin(Math.PI / 3), -1.29 * Math.cos(Math.PI / 3), 0]);
    const o3 = m.addAtom('O', [1.29 * Math.sin(Math.PI / 3), -1.29 * Math.cos(Math.PI / 3), 0]);
    m.addBond(c, o1, 2);
    m.addBond(c, o2, 1);
    m.addBond(c, o3, 1);
    m.addAtom('Na', [-2.6, -1.5, 0]);
    m.addAtom('Na', [2.6, -1.5, 0]);
    out['na2co3'] = m.toSdf('na2co3');
  }

  // 19. caco3: trigonal planar CO3(2-) + Ca2+ counterion
  {
    const m = new MolBuilder();
    const c = m.addAtom('C', [0, 0, 0]);
    const o1 = m.addAtom('O', [0, 1.29, 0]);
    const o2 = m.addAtom('O', [-1.29 * Math.sin(Math.PI / 3), -1.29 * Math.cos(Math.PI / 3), 0]);
    const o3 = m.addAtom('O', [1.29 * Math.sin(Math.PI / 3), -1.29 * Math.cos(Math.PI / 3), 0]);
    m.addBond(c, o1, 2);
    m.addBond(c, o2, 1);
    m.addBond(c, o3, 1);
    m.addAtom('Ca', [0, -2.55, 0]);
    out['caco3'] = m.toSdf('caco3');
  }

  // 20. acetic-acid: CH3-C(=O)-OH
  {
    const m = new MolBuilder();
    const c1 = m.addAtom('C', [0, 0, 0]);
    const c2 = m.addAtom('C', [-1.5, 0, 0]);
    const o1 = m.addAtom('O', [1.21 * Math.cos(Math.PI / 3), 1.21 * Math.sin(Math.PI / 3), 0]);
    const o2Pos: Vec3 = [1.36 * Math.cos(-Math.PI / 3), 1.36 * Math.sin(-Math.PI / 3), 0];
    const o2 = m.addAtom('O', o2Pos);
    const ho = m.addAtom('H', [o2Pos[0] + 0.97, o2Pos[1], 0]);
    m.addBond(c1, c2, 1);
    m.addBond(c1, o1, 2);
    m.addBond(c1, o2, 1);
    m.addBond(o2, ho, 1);
    m.addMethyl(c2, c1, 1.09, 0);
    out['acetic-acid'] = m.toSdf('acetic-acid');
  }

  return out;
}

const sdfMap = build3dStructures();
for (const [id, content] of Object.entries(sdfMap)) {
  writeFileSync(join(SDF3D_DIR, `${id}.sdf`), content, 'utf-8');
}

console.log(
  `Generated ${Object.keys(GHS_PICTOGRAMS).length} GHS SVGs, ${Object.keys(STRUCTURES_2D).length} 2D SVGs, and ${Object.keys(sdfMap).length} 3D SDF files.`
);
