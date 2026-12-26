import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import {
  ChemOpsDomainError,
  ChemOpsEngine,
} from '../src/chemops/engine';
import { ChemOpsAuthError } from '../src/chemops/crypto-and-rbac';

function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: unknown,
  extraHeaders?: Record<string, string>
) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
    'Access-Control-Allow-Headers':
      'Content-Type, Authorization, X-Tenant-Id, X-Actor-Id',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

export function createChemOpsHttpServer(engine: ChemOpsEngine = new ChemOpsEngine()) {
  return createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
        'Access-Control-Allow-Headers':
          'Content-Type, Authorization, X-Tenant-Id, X-Actor-Id',
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
      });
      res.end();
      return;
    }

    const url = new URL(req.url || '/', 'http://localhost');
    const path = url.pathname;
    const tenantId =
      (req.headers['x-tenant-id'] as string) || 'tenant-dongnai-01';
    const actorId = (req.headers['x-actor-id'] as string) || 'u-dn-admin';

    try {
      if (req.method === 'GET' && path === '/api/v1/health') {
        const chain = engine.verifyTenantAuditChain(tenantId);
        sendJson(res, 200, {
          data: {
            service: 'chemops-vn-api',
            version: '2.0.0-b2b',
            auditChainIntegrity: chain,
          },
        });
        return;
      }

      if (req.method === 'GET' && path === '/api/v1/tenants') {
        sendJson(res, 200, { data: engine.getTenants() });
        return;
      }

      if (req.method === 'GET' && path === '/api/v1/sds-versions') {
        sendJson(res, 200, {
          data: engine.listSdsVersions(tenantId, actorId),
        });
        return;
      }

      if (req.method === 'POST' && path === '/api/v1/sds-versions') {
        const body = await readJsonBody(req);
        const created = engine.uploadSdsVersion({
          tenantId,
          actorId,
          chemicalId: String(body.chemicalId || 'h2so4'),
          cas: String(body.cas || ''),
          versionTag: String(body.versionTag || 'v1.0'),
          supplierName: String(body.supplierName || ''),
          originCountry: (body.originCountry as 'CN' | 'VN') || 'CN',
          fileName: String(body.fileName || 'SDS.pdf'),
          mandatoryPpe: String(body.mandatoryPpe || ''),
        });
        sendJson(res, 201, { data: created });
        return;
      }

      if (
        req.method === 'GET' &&
        path.startsWith('/api/v1/compliance/cas/')
      ) {
        const cas = decodeURIComponent(
          path.replace('/api/v1/compliance/cas/', '')
        );
        sendJson(res, 200, {
          data: engine.evaluateCasCompliance(tenantId, actorId, cas),
        });
        return;
      }

      if (req.method === 'GET' && path === '/api/v1/compliance/overview') {
        sendJson(res, 200, {
          data: engine.evaluateAllCatalogForTenant(tenantId, actorId),
        });
        return;
      }

      if (req.method === 'GET' && path === '/api/v1/warehouse/lots') {
        sendJson(res, 200, {
          data: engine.listInventoryLots(tenantId, actorId),
        });
        return;
      }

      if (req.method === 'POST' && path === '/api/v1/warehouse/lots') {
        const body = await readJsonBody(req);
        const lot = engine.putawayInboundLot({
          tenantId,
          actorId,
          lotNumber: String(body.lotNumber || ''),
          cas: String(body.cas || ''),
          concentrationPct: Number(body.concentrationPct),
          quantityKg: Number(body.quantityKg),
          targetZoneCode: String(body.targetZoneCode || ''),
          containerMaterial: String(body.containerMaterial || 'HDPE'),
          supplierCnBatch: String(body.supplierCnBatch || ''),
          expiryDate: String(body.expiryDate || '2028-01-01'),
        });
        sendJson(res, 201, { data: lot });
        return;
      }

      if (req.method === 'POST' && path === '/api/v1/qc/work-orders') {
        const body = await readJsonBody(req);
        const wo = engine.createQcDilutionWorkOrder({
          tenantId,
          actorId,
          sopId: String(body.sopId || ''),
          sourceLotId: String(body.sourceLotId || ''),
          targetVolumeMl: Number(body.targetVolumeMl),
          measuredConcentrationPct: Number(body.measuredConcentrationPct),
          measuredDensityGPerMl: Number(body.measuredDensityGPerMl),
          measuredPh: Number(body.measuredPh),
        });
        sendJson(res, 201, { data: wo });
        return;
      }

      if (
        req.method === 'POST' &&
        path.startsWith('/api/v1/qc/work-orders/') &&
        path.endsWith('/sign')
      ) {
        const workOrderId = path
          .replace('/api/v1/qc/work-orders/', '')
          .replace('/sign', '');
        const body = await readJsonBody(req);
        const signed = engine.approveAndSignQcWorkOrder({
          tenantId,
          approverId: actorId,
          workOrderId,
          totpCode: String(body.totpCode || ''),
        });
        sendJson(res, 200, { data: signed });
        return;
      }

      if (req.method === 'POST' && path === '/api/v1/ai/assistant') {
        const body = await readJsonBody(req);
        const reply = engine.askAiAssistant({
          tenantId,
          actorId,
          prompt: String(body.prompt || ''),
          rawSdsText: body.rawSdsText ? String(body.rawSdsText) : undefined,
        });
        sendJson(res, reply.blocked ? 422 : 200, { data: reply });
        return;
      }

      if (req.method === 'GET' && path === '/api/v1/audit-logs') {
        sendJson(res, 200, {
          data: engine.getAuditLogs(tenantId, actorId),
          meta: engine.verifyTenantAuditChain(tenantId),
        });
        return;
      }

      if (req.method === 'GET' && path === '/api/v1/reports/inventory.csv') {
        const csv = engine.exportInventoryComplianceExcelCsv(tenantId, actorId);
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition':
            'attachment; filename="chemops-dongnai-inventory-compliance.csv"',
        });
        res.end(csv);
        return;
      }

      sendJson(res, 404, {
        error: { code: 'not_found', message: `Route ${path} not found` },
      });
    } catch (err) {
      if (err instanceof ChemOpsAuthError) {
        sendJson(res, err.statusCode, {
          error: { code: err.code, message: err.message },
        });
        return;
      }
      if (err instanceof ChemOpsDomainError) {
        sendJson(res, err.statusCode, {
          error: { code: err.code, message: err.message },
        });
        return;
      }
      sendJson(res, 500, {
        error: {
          code: 'internal_error',
          message: 'Unexpected server error',
        },
      });
    }
  });
}
