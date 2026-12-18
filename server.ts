import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Ephemeral signing key for Model 2 simulated identity tokens (never exposed to client)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

type IdentityRole = 'pilgrim' | 'operator' | 'provider_rep' | 'supervisor' | 'admin';

interface TestIdentityAccount {
  accountId: string;
  displayNameEn: string;
  displayNameAr: string;
  role: IdentityRole;
  roleLabelEn: string;
  roleLabelAr: string;
  hostSource: string;
  departmentEn: string;
  departmentAr: string;
  scopedProviderId?: string;
  scopedProviderNameEn?: string;
  scopedProviderNameAr?: string;
  permissions: string[];
  identityBadge: string;
}

const SIMULATED_TEST_ACCOUNTS: Record<string, TestIdentityAccount> = {
  acct_pilgrim: {
    accountId: 'acct_pilgrim',
    displayNameEn: 'Ahmad Al-Qahtani (Simulated)',
    displayNameAr: 'أحمد القحطاني (حساب محاكاة)',
    role: 'pilgrim',
    roleLabelEn: 'Pilgrim / Guest of Allah',
    roleLabelAr: 'ضيف الرحمن',
    hostSource: 'Simulated Nusuk Identity',
    departmentEn: 'Individual Beneficiary',
    departmentAr: 'مستفيد فردي',
    permissions: ['case:create', 'case:read_own', 'case:track_own'],
    identityBadge: 'SIM-ID-PLG-01',
  },
  acct_operator: {
    accountId: 'acct_operator',
    displayNameEn: 'Khalid Al-Harbi (Simulated)',
    displayNameAr: 'خالد الحربي (حساب محاكاة)',
    role: 'operator',
    roleLabelEn: 'Service Operator',
    roleLabelAr: 'المشغّل',
    hostSource: 'Simulated Unified Ops SSO',
    departmentEn: 'Field Dispatch Desk A',
    departmentAr: 'مكتب التشغيل الميداني (أ)',
    permissions: ['case:read_assigned', 'case:triage', 'case:update_status', 'case:respond'],
    identityBadge: 'SIM-ID-OPS-02',
  },
  acct_provider: {
    accountId: 'acct_provider',
    displayNameEn: 'Faisal Al-Otaibi (Simulated)',
    displayNameAr: 'فيصل العتيبي (حساب محاكاة)',
    role: 'provider_rep',
    roleLabelEn: 'Service Provider Representative',
    roleLabelAr: 'ممثل مقدم الخدمة',
    hostSource: 'Simulated Provider Portal SSO',
    departmentEn: 'Al-Safwa Hospitality Group (Sample)',
    departmentAr: 'مجموعة الصفوة للضيافة (عينة)',
    scopedProviderId: 'prov_safwa_hospitality',
    scopedProviderNameEn: 'Al-Safwa Hospitality Group (Sample)',
    scopedProviderNameAr: 'مجموعة الصفوة للضيافة (عينة)',
    permissions: ['provider:read_scoped', 'provider:respond', 'provider:upload_proof', 'provider:view_sla'],
    identityBadge: 'SIM-ID-PRV-03',
  },
  acct_supervisor: {
    accountId: 'acct_supervisor',
    displayNameEn: 'Nora Al-Dossary (Simulated)',
    displayNameAr: 'نورة الدوسري (حساب محاكاة)',
    role: 'supervisor',
    roleLabelEn: 'Supervisor / Operations Manager',
    roleLabelAr: 'المشرف / مدير العمليات',
    hostSource: 'Simulated Executive Ops SSO',
    departmentEn: 'Service Oversight & SLA',
    departmentAr: 'إدارة الإشراف ومستويات الخدمة',
    permissions: [
      'case:read_all',
      'case:verify',
      'case:resolve',
      'case:escalate',
      'analytics:read',
      'patterns:read',
    ],
    identityBadge: 'SIM-ID-SUP-04',
  },
  acct_admin: {
    accountId: 'acct_admin',
    displayNameEn: 'Tariq Al-Sulaiman (Simulated)',
    displayNameAr: 'طارق السليمان (حساب محاكاة)',
    role: 'admin',
    roleLabelEn: 'Authorized Administrator',
    roleLabelAr: 'مدير النظام المعتمد',
    hostSource: 'Simulated Privileged Access SSO',
    departmentEn: 'Platform Security & Integrations',
    departmentAr: 'أمن المنصة والتكاملات',
    permissions: [
      'admin:config',
      'admin:rbac_view',
      'admin:integrations',
      'admin:audit_logs',
      'case:read_all',
    ],
    identityBadge: 'SIM-ID-ADM-05',
  },
};

interface AuditEntry {
  id: string;
  timestamp: string;
  actorAccountId: string;
  actorRole: string;
  action: string;
  resource: string;
  outcome: 'allowed' | 'denied';
  reason: string;
}

const securityAuditLog: AuditEntry[] = [];

function recordAudit(entry: Omit<AuditEntry, 'id' | 'timestamp'>) {
  securityAuditLog.unshift({
    id: `aud_${crypto.randomBytes(4).toString('hex')}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
  if (securityAuditLog.length > 80) {
    securityAuditLog.length = 80;
  }
}

function signIdentityToken(payload: {
  accountId: string;
  role: IdentityRole;
  scopedProviderId?: string;
  iat: number;
  exp: number;
}): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyIdentityToken(token: string): TestIdentityAccount | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      accountId: string;
      exp: number;
    };
    if (!decoded.exp || Date.now() > decoded.exp) return null;
    return SIMULATED_TEST_ACCOUNTS[decoded.accountId] || null;
  } catch {
    return null;
  }
}

function extractBearerAccount(req: Request): TestIdentityAccount | null {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  return verifyIdentityToken(authHeader.slice(7).trim());
}

const IssueSessionSchema = z.object({
  accountId: z.enum([
    'acct_pilgrim',
    'acct_operator',
    'acct_provider',
    'acct_supervisor',
    'acct_admin',
  ]),
});

const FilterCasesSchema = z.object({
  cases: z
    .array(
      z.object({
        id: z.string().max(128),
        caseRef: z.string().max(32),
        providerId: z.string().max(128).optional(),
        status: z.string().max(40),
        urgency: z.string().max(24),
        category: z.string().max(40),
        area: z.string().max(120),
        isOwnReport: z.boolean().optional(),
      }),
    )
    .max(100),
});

const ProbeSchema = z.object({
  target: z.enum([
    'other_provider_case',
    'admin_audit_logs',
    'system_config',
    'all_cases_analytics',
  ]),
});

// Shared Gemini client (server-side only; API key is never exposed to clients)
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for audio transcription (gemini-3.5-transcribe)
const audioAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const CATEGORY_ENUM = [
  'accommodation',
  'transport',
  'catering',
  'guidance',
  'sanitation',
  'medical',
  'safety',
  'other',
] as const;

const URGENCY_ENUM = ['critical', 'high', 'medium', 'low'] as const;

const AnalyzeRequestSchema = z.object({
  text: z.string().trim().min(5).max(4000),
  language: z.enum(['ar', 'en']).default('ar'),
  providers: z
    .array(
      z.object({
        id: z.string().min(1).max(128),
        nameAr: z.string().max(160),
        nameEn: z.string().max(160),
        category: z.enum(CATEGORY_ENUM),
        primaryArea: z.string().max(100),
      }),
    )
    .max(30)
    .default([]),
  obligations: z
    .array(
      z.object({
        id: z.string().min(1).max(128),
        code: z.string().max(64),
        category: z.enum(CATEGORY_ENUM),
        titleAr: z.string().max(200),
        titleEn: z.string().max(200),
        clauseSummaryEn: z.string().max(800),
        slaHours: z.number().min(0.5).max(168),
      }),
    )
    .max(40)
    .default([]),
  existingCases: z
    .array(
      z.object({
        id: z.string().min(1).max(128),
        caseRef: z.string().max(32),
        titleEn: z.string().max(240),
        category: z.enum(CATEGORY_ENUM),
        area: z.string().max(120),
        status: z.string().max(40),
      }),
    )
    .max(50)
    .default([]),
});

const TranscribeRequestSchema = z.object({
  audioBase64: z.string().min(20).max(10_000_000),
  mimeType: z
    .enum(['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg'])
    .default('audio/webm'),
  language: z.enum(['ar', 'en']).default('ar'),
});

const PatternsRequestSchema = z.object({
  language: z.enum(['ar', 'en']).default('en'),
  cases: z
    .array(
      z.object({
        caseRef: z.string().max(32),
        category: z.enum(CATEGORY_ENUM),
        area: z.string().max(120),
        urgency: z.enum(URGENCY_ENUM),
        status: z.string().max(40),
        titleEn: z.string().max(240),
        titleAr: z.string().max(240),
        providerNameEn: z.string().max(160).optional(),
      }),
    )
    .max(60),
});

function requireApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_NOT_CONFIGURED',
      message:
        'AI processing service is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

function mapGeminiError(error: unknown): { status: number; code: string; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('401') || raw.includes('403')) {
    return {
      status: 403,
      code: 'GEMINI_AUTH_ERROR',
      message: 'Please check the API key configured in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      code: 'GEMINI_QUOTA_ERROR',
      message: 'AI processing quota has been reached. Please try again shortly or verify billing in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    code: 'GEMINI_UPSTREAM_ERROR',
    message: 'Unable to complete AI analysis right now. Please retry in a moment.',
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '12mb' }));

  // Baseline security headers
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'sura-platform-api',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // 1. Intelligent Complaint Analysis (Structured JSON via Interactions API)
  app.post('/api/ai/analyze-complaint', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;

    const parsed = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'Please provide a valid complaint description (5–4000 characters).',
        details: parsed.error.flatten(),
      });
      return;
    }

    const { text, language, providers, obligations, existingCases } = parsed.data;
    const providerIds = new Set(providers.map((p) => p.id));
    const obligationIds = new Set(obligations.map((o) => o.id));
    const existingCaseIds = new Set(existingCases.map((c) => c.id));

    const systemInstruction = [
      'You are SURA Operational Triage Assistant for Hajj & Umrah service operations in Saudi Arabia.',
      'Your task is to structure an incoming pilgrim complaint into accurate operational fields.',
      'STRICT GUARDRAILS:',
      '1. Never make legally binding decisions, penalties, fines, or regulatory determinations.',
      '2. Never fabricate contractual obligations, government decrees, or provider licenses.',
      '3. For suggestedProviderId, return ONLY an exact ID from the supplied providers array, or empty string "" if none match.',
      '4. For matchedObligationId, return ONLY an exact ID from the supplied obligations array, or empty string "" if none clearly apply.',
      '5. For possibleDuplicateCaseId, return ONLY an exact ID from existingCases if the issue and area clearly overlap, or empty string "".',
      '6. Extract factual details directly from the report without embellishing facts.',
      '7. Always output both Arabic (titleAr, summaryAr, area) and English (titleEn, summaryEn) fields cleanly.',
      '8. Base urgency strictly on operational safety/vulnerability rules: critical (immediate medical/safety/elderly heat risk), high (severe accommodation/AC/water/stranded transport disruption), medium (partial service degradation or delayed response), low (general inquiry/minor inconvenience).',
    ].join('\n');

    const promptPayload = JSON.stringify({
      reportLanguage: language,
      complaintText: text,
      availableSampleProviders: providers,
      availableSampleObligations: obligations,
      recentOpenCases: existingCases,
    });

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: systemInstruction,
        input: `Analyze this pilgrim complaint and return the structured operational assessment JSON:\n${promptPayload}`,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              titleAr: { type: 'string' },
              titleEn: { type: 'string' },
              category: {
                type: 'string',
                enum: [...CATEGORY_ENUM],
              },
              subCategory: { type: 'string' },
              area: { type: 'string' },
              locationDetail: { type: 'string' },
              urgency: {
                type: 'string',
                enum: [...URGENCY_ENUM],
              },
              priorityRationale: { type: 'string' },
              suggestedProviderId: { type: 'string' },
              matchedObligationId: { type: 'string' },
              possibleDuplicateCaseId: { type: 'string' },
              extractedFacts: {
                type: 'array',
                items: { type: 'string' },
              },
              summaryAr: { type: 'string' },
              summaryEn: { type: 'string' },
            },
            required: [
              'titleAr',
              'titleEn',
              'category',
              'subCategory',
              'area',
              'locationDetail',
              'urgency',
              'priorityRationale',
              'suggestedProviderId',
              'matchedObligationId',
              'possibleDuplicateCaseId',
              'extractedFacts',
              'summaryAr',
              'summaryEn',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'EMPTY_AI_RESPONSE',
          message: 'AI returned an empty analysis. Please retry.',
        });
        return;
      }

      const result = JSON.parse(rawText) as {
        titleAr: string;
        titleEn: string;
        category: string;
        subCategory: string;
        area: string;
        locationDetail: string;
        urgency: string;
        priorityRationale: string;
        suggestedProviderId: string;
        matchedObligationId: string;
        possibleDuplicateCaseId: string;
        extractedFacts: string[];
        summaryAr: string;
        summaryEn: string;
      };

      // Server-side verification: strictly enforce allowlisted reference IDs (zero hallucinated IDs)
      const safeProviderId =
        result.suggestedProviderId && providerIds.has(result.suggestedProviderId)
          ? result.suggestedProviderId
          : '';
      const safeObligationId =
        result.matchedObligationId && obligationIds.has(result.matchedObligationId)
          ? result.matchedObligationId
          : '';
      const safeDuplicateId =
        result.possibleDuplicateCaseId && existingCaseIds.has(result.possibleDuplicateCaseId)
          ? result.possibleDuplicateCaseId
          : '';

      const safeCategory = CATEGORY_ENUM.includes(result.category as (typeof CATEGORY_ENUM)[number])
        ? result.category
        : 'other';
      const safeUrgency = URGENCY_ENUM.includes(result.urgency as (typeof URGENCY_ENUM)[number])
        ? result.urgency
        : 'medium';

      res.json({
        analysis: {
          titleAr: String(result.titleAr || '').slice(0, 220),
          titleEn: String(result.titleEn || '').slice(0, 220),
          category: safeCategory,
          subCategory: String(result.subCategory || '').slice(0, 120),
          area: String(result.area || 'Makkah').slice(0, 120),
          locationDetail: String(result.locationDetail || '').slice(0, 220),
          urgency: safeUrgency,
          priorityRationale: String(result.priorityRationale || '').slice(0, 750),
          suggestedProviderId: safeProviderId,
          matchedObligationId: safeObligationId,
          possibleDuplicateCaseId: safeDuplicateId,
          extractedFacts: Array.isArray(result.extractedFacts)
            ? result.extractedFacts.slice(0, 8).map((item) => String(item).slice(0, 240))
            : [],
          summaryAr: String(result.summaryAr || '').slice(0, 1000),
          summaryEn: String(result.summaryEn || '').slice(0, 1000),
          disclaimer:
            language === 'ar'
              ? 'هذا التحليل استرشادي لدعم التشغيل فقط، ولا يُعد قراراً نظامياً أو تعاقدياً ملزماً. يجب مراجعة مشرف العمليات قبل أي تصعيد أو إغلاق.'
              : 'This analysis is advisory operational assistance only and does not constitute a legally binding or regulatory decision. Human operator review is required.',
        },
      });
    } catch (error) {
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.code, message: mapped.message });
    }
  });

  // 2. Voice-to-Text Audio Transcription (Gemini 3.5 Transcribe on v1beta)
  app.post('/api/ai/transcribe', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;

    const parsed = TranscribeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'INVALID_AUDIO',
        message: 'Invalid audio payload provided for transcription.',
      });
      return;
    }

    const { audioBase64, mimeType, language } = parsed.data;
    const normalizedMime = mimeType === 'audio/mp3' ? 'audio/mp3' : mimeType;

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: normalizedMime,
          },
          {
            type: 'text',
            text:
              language === 'ar'
                ? 'Transcribe this spoken Hajj or Umrah service report verbatim in its original language (Arabic if spoken in Arabic).'
                : 'Transcribe this spoken Hajj or Umrah service report verbatim in its original language.',
          },
        ],
        store: false,
      });

      res.json({
        transcript: (interaction.output_text || '').trim(),
      });
    } catch (error) {
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.code, message: mapped.message });
    }
  });

  // 3. Operational Pattern Detection across active & recent cases
  app.post('/api/ai/patterns', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;

    const parsed = PatternsRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'Please supply a valid array of cases for pattern detection.',
      });
      return;
    }

    if (parsed.data.cases.length === 0) {
      res.json({ patterns: [] });
      return;
    }

    const { language, cases } = parsed.data;
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'You are an operational intelligence analyst for Hajj & Umrah service operations. Identify up to 3 emerging patterns, recurring clusters, or operational bottlenecks strictly grounded in the provided case records. Reference exact caseRef IDs. Never invent facts, contracts, penalties, or legal authorities.',
        input: JSON.stringify({ outputLanguage: language, cases }),
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              patterns: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    area: { type: 'string' },
                    severity: { type: 'string', enum: ['high', 'medium', 'low'] },
                    observation: { type: 'string' },
                    suggestedAction: { type: 'string' },
                    relatedCaseRefs: { type: 'array', items: { type: 'string' } },
                  },
                  required: ['title', 'area', 'severity', 'observation', 'suggestedAction', 'relatedCaseRefs'],
                },
              },
            },
            required: ['patterns'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{"patterns":[]}';
      const parsedOut = JSON.parse(rawText) as { patterns?: unknown[] };
      res.json({
        patterns: Array.isArray(parsedOut.patterns) ? parsedOut.patterns.slice(0, 4) : [],
      });
    } catch (error) {
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.code, message: mapped.message });
    }
  });

  // 4. Model 2 — Simulated Identity Token Issuance & Server-Side RBAC Verification
  app.get('/api/identity/accounts', (_req: Request, res: Response) => {
    res.json({
      simulated: true,
      accounts: Object.values(SIMULATED_TEST_ACCOUNTS).map((a) => ({
        accountId: a.accountId,
        displayNameEn: a.displayNameEn,
        displayNameAr: a.displayNameAr,
        role: a.role,
        roleLabelEn: a.roleLabelEn,
        roleLabelAr: a.roleLabelAr,
        hostSource: a.hostSource,
        departmentEn: a.departmentEn,
        departmentAr: a.departmentAr,
        scopedProviderId: a.scopedProviderId,
        scopedProviderNameEn: a.scopedProviderNameEn,
        scopedProviderNameAr: a.scopedProviderNameAr,
        identityBadge: a.identityBadge,
      })),
    });
  });

  app.post('/api/identity/issue-session', (req: Request, res: Response) => {
    const parsed = IssueSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_ACCOUNT', message: 'Invalid simulated account ID.' });
      return;
    }
    const account = SIMULATED_TEST_ACCOUNTS[parsed.data.accountId];
    const iat = Date.now();
    const exp = iat + 60 * 60 * 1000; // 1 hour short-lived simulated token
    const token = signIdentityToken({
      accountId: account.accountId,
      role: account.role,
      scopedProviderId: account.scopedProviderId,
      iat,
      exp,
    });

    recordAudit({
      actorAccountId: account.accountId,
      actorRole: account.role,
      action: 'SESSION_ISSUED',
      resource: `identity:${account.accountId}`,
      outcome: 'allowed',
      reason: `Issued signed Bearer token via ${account.hostSource}; auto-routed to ${account.role}.`,
    });

    res.json({
      token,
      expiresAt: new Date(exp).toISOString(),
      identity: account,
      activationTrace: [
        { step: 'host_auth', status: 'verified', detail: account.hostSource },
        { step: 'token_issued', status: 'verified', detail: `HMAC-SHA256 · exp 60m` },
        { step: 'permissions_resolved', status: 'verified', detail: `${account.permissions.length} scoped permissions` },
        { step: 'workspace_activated', status: 'verified', detail: account.role },
      ],
    });
  });

  // 4b. PROTOTYPE ONLY — Simple Demo PIN Login (clearly separated from production auth)
  const DEMO_PIN_BY_ACCOUNT: Record<string, string> = {
    acct_pilgrim: '1234',
    acct_operator: '2345',
    acct_provider: '3456',
    acct_supervisor: '4567',
    acct_admin: '5678',
  };

  const DemoLoginSchema = z.object({
    pin: z.string().trim().regex(/^\d{4}$/, 'PIN must be exactly 4 digits.'),
    accountId: z
      .enum(['acct_pilgrim', 'acct_operator', 'acct_provider', 'acct_supervisor', 'acct_admin'])
      .optional(),
  });

  app.post('/api/demo-auth/login', (req: Request, res: Response) => {
    const parsed = DemoLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'INVALID_PIN_FORMAT',
        message: 'Please enter a 4-digit numeric demo PIN (1234, 2345, 3456, 4567, or 5678).',
      });
      return;
    }

    const { pin, accountId } = parsed.data;
    let matchedAccountId: string | null = null;

    if (accountId) {
      if (DEMO_PIN_BY_ACCOUNT[accountId] === pin) {
        matchedAccountId = accountId;
      }
    } else {
      matchedAccountId =
        Object.keys(DEMO_PIN_BY_ACCOUNT).find((id) => DEMO_PIN_BY_ACCOUNT[id] === pin) || null;
    }

    if (!matchedAccountId) {
      recordAudit({
        actorAccountId: accountId || 'unknown',
        actorRole: 'anonymous',
        action: 'DEMO_LOGIN_FAILED',
        resource: 'demo_auth',
        outcome: 'denied',
        reason: accountId
          ? `PIN mismatch for selected demo account ${accountId}.`
          : 'Unrecognized demo PIN entered.',
      });
      res.status(401).json({
        error: 'INVALID_DEMO_PIN',
        message: accountId
          ? 'The PIN does not match the selected demo account.'
          : 'Unrecognized demo PIN. Available test PINs: 1234, 2345, 3456, 4567, 5678.',
      });
      return;
    }

    const account = SIMULATED_TEST_ACCOUNTS[matchedAccountId];
    const iat = Date.now();
    const exp = iat + 6 * 60 * 60 * 1000;
    const token = signIdentityToken({
      accountId: account.accountId,
      role: account.role,
      scopedProviderId: account.scopedProviderId,
      iat,
      exp,
    });

    recordAudit({
      actorAccountId: account.accountId,
      actorRole: account.role,
      action: 'DEMO_LOGIN_SUCCESS',
      resource: `demo_auth:${account.accountId}`,
      outcome: 'allowed',
      reason: `Prototype demo PIN accepted; routed to ${account.role}.`,
    });

    res.json({
      demoOnly: true,
      token,
      expiresAt: new Date(exp).toISOString(),
      identity: account,
      activationTrace: [
        { step: 'demo_pin_check', status: 'verified', detail: 'Prototype PIN login' },
        { step: 'token_issued', status: 'verified', detail: 'Signed demo session token' },
        { step: 'permissions_resolved', status: 'verified', detail: `${account.permissions.length} demo permissions` },
        { step: 'workspace_activated', status: 'verified', detail: account.role },
      ],
    });
  });

  app.post('/api/identity/verify-session', (req: Request, res: Response) => {
    const account = extractBearerAccount(req);
    if (!account) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Invalid or expired identity token.',
      });
      return;
    }
    res.json({ verified: true, identity: account });
  });

  app.post('/api/identity/filter-cases', (req: Request, res: Response) => {
    const account = extractBearerAccount(req);
    if (!account) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Signed identity token required.' });
      return;
    }
    const parsed = FilterCasesSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_REQUEST', message: 'Invalid cases array.' });
      return;
    }

    const all = parsed.data.cases;
    let allowedIds: string[] = [];
    let deniedCount = 0;
    let scopeRule = '';

    if (account.role === 'supervisor' || account.role === 'admin') {
      allowedIds = all.map((c) => c.id);
      scopeRule = 'Full oversight scope (case:read_all).';
    } else if (account.role === 'operator') {
      allowedIds = all.filter((c) => c.status !== 'resolved').map((c) => c.id);
      deniedCount = all.length - allowedIds.length;
      scopeRule = 'Active operational queue only (archived resolved records hidden from triage desk).';
    } else if (account.role === 'provider_rep') {
      allowedIds = all.filter((c) => c.providerId === account.scopedProviderId).map((c) => c.id);
      deniedCount = all.length - allowedIds.length;
      scopeRule = `Strictly isolated to providerId=${account.scopedProviderId}.`;
    } else {
      allowedIds = all.filter((c) => Boolean(c.isOwnReport)).map((c) => c.id);
      deniedCount = all.length - allowedIds.length;
      scopeRule = 'Strictly isolated to pilgrim own reports (case:read_own).';
    }

    res.json({
      role: account.role,
      scopedProviderId: account.scopedProviderId || null,
      allowedIds,
      deniedCount,
      scopeRule,
    });
  });

  app.post('/api/identity/probe-access', (req: Request, res: Response) => {
    const account = extractBearerAccount(req);
    if (!account) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Missing or invalid token.' });
      return;
    }
    const parsed = ProbeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_TARGET', message: 'Invalid probe target.' });
      return;
    }
    const { target } = parsed.data;
    const permissionMap: Record<typeof target, { required: string; resource: string }> = {
      other_provider_case: { required: 'case:read_all', resource: 'provider:prov_rawdah_transport/cases' },
      admin_audit_logs: { required: 'admin:audit_logs', resource: '/api/identity/audit-logs' },
      system_config: { required: 'admin:config', resource: '/api/identity/config' },
      all_cases_analytics: { required: 'analytics:read', resource: '/api/analytics/overview' },
    };

    const check = permissionMap[target];
    const allowed = account.permissions.includes(check.required);
    recordAudit({
      actorAccountId: account.accountId,
      actorRole: account.role,
      action: 'ACCESS_PROBE',
      resource: check.resource,
      outcome: allowed ? 'allowed' : 'denied',
      reason: allowed
        ? `Permission '${check.required}' verified on server.`
        : `Missing required permission '${check.required}' for role '${account.role}'.`,
    });

    res.status(allowed ? 200 : 403).json({
      allowed,
      httpStatus: allowed ? 200 : 403,
      role: account.role,
      requiredPermission: check.required,
      resource: check.resource,
      message: allowed
        ? `Access granted: '${check.required}' is authorized for ${account.roleLabelEn}.`
        : `403 Forbidden: Role '${account.roleLabelEn}' lacks '${check.required}'. Event recorded in audit log.`,
    });
  });

  app.get('/api/identity/audit-logs', (req: Request, res: Response) => {
    const account = extractBearerAccount(req);
    if (!account) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Authentication token required.' });
      return;
    }
    if (!account.permissions.includes('admin:audit_logs')) {
      recordAudit({
        actorAccountId: account.accountId,
        actorRole: account.role,
        action: 'AUDIT_LOG_READ_ATTEMPT',
        resource: '/api/identity/audit-logs',
        outcome: 'denied',
        reason: `Role '${account.role}' attempted to read restricted security audit log.`,
      });
      res.status(403).json({
        error: 'FORBIDDEN',
        message: 'Only Authorized Administrators may access security audit logs.',
      });
      return;
    }
    res.json({ logs: securityAuditLog });
  });

  app.get('/api/identity/rbac-matrix', (_req: Request, res: Response) => {
    res.json({
      roles: Object.values(SIMULATED_TEST_ACCOUNTS).map((a) => ({
        role: a.role,
        roleLabelEn: a.roleLabelEn,
        roleLabelAr: a.roleLabelAr,
        permissions: a.permissions,
        scope: a.scopedProviderId ? `Provider: ${a.scopedProviderId}` : a.role === 'pilgrim' ? 'Own reports only' : a.role === 'operator' ? 'Active queue' : 'Full platform',
      })),
    });
  });

  // Unknown API route returns JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'NOT_FOUND', message: 'API route not found.' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const srcAssets = path.resolve(__dirname, 'src/assets');
    if (fs.existsSync(srcAssets)) {
      app.use('/src/assets', express.static(srcAssets));
    }
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SURA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SURA server:', err);
  process.exit(1);
});
