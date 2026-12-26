import type { ChemOpsRole } from './types';

export type ChemOpsPermission =
  | 'catalog:read'
  | 'catalog:write_sds'
  | 'compliance:read'
  | 'compliance:manage_license'
  | 'import:read'
  | 'import:write'
  | 'warehouse:read'
  | 'warehouse:putaway'
  | 'qc:read'
  | 'qc:create_sop'
  | 'qc:approve_sop'
  | 'qc:execute_workorder'
  | 'qc:approve_sign_workorder'
  | 'incident:read'
  | 'incident:write'
  | 'report:export'
  | 'audit:read'
  | 'ai:use'
  | 'webhook:manage';

export const ROLE_PERMISSIONS: Record<ChemOpsRole, readonly ChemOpsPermission[]> = {
  ADMIN: [
    'catalog:read',
    'catalog:write_sds',
    'compliance:read',
    'compliance:manage_license',
    'import:read',
    'import:write',
    'warehouse:read',
    'warehouse:putaway',
    'qc:read',
    'qc:create_sop',
    'qc:approve_sop',
    'qc:execute_workorder',
    'qc:approve_sign_workorder',
    'incident:read',
    'incident:write',
    'report:export',
    'audit:read',
    'ai:use',
    'webhook:manage',
  ],
  EHS: [
    'catalog:read',
    'catalog:write_sds',
    'compliance:read',
    'compliance:manage_license',
    'import:read',
    'warehouse:read',
    'qc:read',
    'qc:create_sop',
    'qc:approve_sop',
    'qc:approve_sign_workorder',
    'incident:read',
    'incident:write',
    'report:export',
    'audit:read',
    'ai:use',
  ],
  WAREHOUSE: [
    'catalog:read',
    'compliance:read',
    'warehouse:read',
    'warehouse:putaway',
    'incident:read',
    'incident:write',
    'report:export',
    'ai:use',
  ],
  QC: [
    'catalog:read',
    'compliance:read',
    'warehouse:read',
    'qc:read',
    'qc:create_sop',
    'qc:execute_workorder',
    'incident:read',
    'report:export',
    'ai:use',
  ],
  PROCUREMENT: [
    'catalog:read',
    'compliance:read',
    'import:read',
    'import:write',
    'warehouse:read',
    'report:export',
    'ai:use',
  ],
  // AUDITOR: Strictly read-only across all modules! Zero write/mutate permissions.
  AUDITOR: [
    'catalog:read',
    'compliance:read',
    'import:read',
    'warehouse:read',
    'qc:read',
    'incident:read',
    'report:export',
    'audit:read',
  ],
};

export class ChemOpsAuthError extends Error {
  public readonly statusCode: 401 | 403;
  public readonly code: string;

  constructor(statusCode: 401 | 403, code: string, message: string) {
    super(message);
    this.name = 'ChemOpsAuthError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function hasRolePermission(
  role: ChemOpsRole,
  permission: ChemOpsPermission
): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function assertRolePermission(
  role: ChemOpsRole,
  permission: ChemOpsPermission
): void {
  if (!hasRolePermission(role, permission)) {
    throw new ChemOpsAuthError(
      403,
      'RBAC_FORBIDDEN',
      `Vai trò "${role}" không có quyền thực hiện thao tác "${permission}" (Kiểm soát phân quyền RBAC).`
    );
  }
}

/**
 * Pure TypeScript deterministic SHA-256 implementation (FIPS 180-4)
 * Runs synchronously and identically in both Node.js REST API and Browser PWA
 * without async WebCrypto latency, producing authentic 64-hex SHA-256 digests
 * for immutable audit hash-chaining and electronic signatures.
 */
const K256 = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(n: number, x: number): number {
  return (x >>> n) | (x << (32 - n));
}

export function sha256Hex(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const bitLenHi = Math.floor((bytes.length * 8) / 0x100000000);
  const bitLenLo = (bytes.length * 8) >>> 0;

  const paddedLen = ((bytes.length + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;

  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
      const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

export function hmacSha256Hex(secret: string, payload: string): string {
  // Deterministic keyed digest for webhook signatures
  const blockSize = 64;
  let keyBytes = new TextEncoder().encode(secret);
  if (keyBytes.length > blockSize) {
    const hashedHex = sha256Hex(secret);
    keyBytes = new Uint8Array(
      hashedHex.match(/.{2}/g)!.map((b) => parseInt(b, 16))
    );
  }
  const paddedKey = new Uint8Array(blockSize);
  paddedKey.set(keyBytes);

  const oKeyPad = new Uint8Array(blockSize);
  const iKeyPad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    oKeyPad[i] = paddedKey[i] ^ 0x5c;
    iKeyPad[i] = paddedKey[i] ^ 0x36;
  }

  const innerStr =
    Array.from(iKeyPad, (b) => String.fromCharCode(b)).join('') + payload;
  const innerHex = sha256Hex(innerStr);
  const outerStr =
    Array.from(oKeyPad, (b) => String.fromCharCode(b)).join('') + innerHex;
  return sha256Hex(outerStr);
}

/**
 * Generates and verifies deterministic 30-second 6-digit 2FA codes per user seed.
 */
export function generateCurrentTotpCode(
  secretSeed: string,
  nowMs: number = Date.now()
): string {
  const step = Math.floor(nowMs / 30_000);
  const digest = sha256Hex(`TOTP:${secretSeed}:${step}`);
  const num = parseInt(digest.slice(0, 8), 16) % 1_000_000;
  return String(num).padStart(6, '0');
}

export function verifyTotpCode(
  secretSeed: string,
  submittedCode: string,
  nowMs: number = Date.now()
): boolean {
  const clean = submittedCode.trim();
  if (!/^\d{6}$/.test(clean)) return false;
  // Accept current 30s window and +/- 1 step clock-skew window
  for (const offset of [-30_000, 0, 30_000]) {
    if (generateCurrentTotpCode(secretSeed, nowMs + offset) === clean) {
      return true;
    }
  }
  return false;
}
