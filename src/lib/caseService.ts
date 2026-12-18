/**
 * Demo-mode case service backed by browser localStorage with reactive pub/sub.
 *
 * Allows full end-to-end testing across Pilgrim, Operator, Provider, Supervisor,
 * and Administrator interfaces using internal Demo PIN Login—with NO Google Sign-In
 * or external authentication required.
 *
 * Note: Production Firestore security rules remain hardened and untouched in
 * `firestore.rules` for future production deployment.
 */
import { loadStoredDemoSession } from '@/src/lib/demoAuth';
import {
  buildSeedCases,
  SAMPLE_HOTEL_EVIDENCE_IMAGE,
  SIMULATED_ESCALATION_POLICIES,
  SIMULATED_OBLIGATIONS,
  SIMULATED_PROVIDERS,
} from '@/src/lib/sampleData';
import type {
  AiAnalysisResult,
  CaseCategory,
  CaseEvent,
  CaseEvidence,
  CaseUrgency,
  EscalationPolicy,
  IntakeChannel,
  Language,
  OperationalCase,
  ServiceObligation,
  ServiceProvider,
  UserProfile,
  WorkspaceRole,
} from '@/src/types/sura';

export const ADMIN_BOOTSTRAP_EMAIL = '';

const CASES_KEY = 'sura_demo_cases_v1';
const EVENTS_KEY = 'sura_demo_events_v1';
const EVIDENCE_KEY = 'sura_demo_evidence_v1';
const POLICIES_KEY = 'sura_demo_policies_v1';

type CasesListener = (cases: OperationalCase[]) => void;
const listeners = new Set<CasesListener>();

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

function getCurrentActor(): { uid: string; label: string; role: string } {
  const session = loadStoredDemoSession();
  if (session) {
    return {
      uid: session.accountId,
      label: session.displayNameEn,
      role: session.role,
    };
  }
  return {
    uid: 'acct_pilgrim',
    label: 'Demo User',
    role: 'pilgrim',
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors in restricted frames
  }
}

function readCasesInternal(): OperationalCase[] {
  let list = readJson<OperationalCase[]>(CASES_KEY, []);
  if (list.length === 0) {
    const seeded = buildSeedCases('acct_pilgrim');
    list = seeded;
    writeJson(CASES_KEY, seeded);
    const eventsMap = readJson<Record<string, CaseEvent[]>>(EVENTS_KEY, {});
    for (const c of seeded) {
      eventsMap[c.id] = [
        {
          id: sanitizeId(`ev_init_${c.id}`),
          caseId: c.id,
          actorUid: 'system',
          actorRole: 'system',
          actorLabel: 'SURA Sample Seed',
          actionType: 'received',
          summaryAr: `تم تحميل الحالة التجريبية ${c.caseRef} ضمن بيانات المحاكاة.`,
          summaryEn: `Simulated sample case ${c.caseRef} loaded into workspace.`,
          createdAt: c.createdAt,
        },
      ];
    }
    writeJson(EVENTS_KEY, eventsMap);
  }
  return [...list].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

function notifyListeners(nextCases: OperationalCase[]) {
  const sorted = [...nextCases].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  for (const listener of listeners) {
    listener(sorted);
  }
}

function saveCasesInternal(nextCases: OperationalCase[]) {
  writeJson(CASES_KEY, nextCases);
  notifyListeners(nextCases);
}

function appendCaseEvent(caseId: string, event: CaseEvent) {
  const map = readJson<Record<string, CaseEvent[]>>(EVENTS_KEY, {});
  const list = map[caseId] || [];
  list.push(event);
  map[caseId] = list;
  writeJson(EVENTS_KEY, map);
}

function appendCaseEvidence(caseId: string, item: CaseEvidence) {
  const map = readJson<Record<string, CaseEvidence[]>>(EVIDENCE_KEY, {});
  const list = map[caseId] || [];
  list.push(item);
  map[caseId] = list;
  writeJson(EVIDENCE_KEY, map);
}

export function subscribeDemoCases(listener: CasesListener): () => void {
  listeners.add(listener);
  listener(readCasesInternal());

  const onStorage = (ev: StorageEvent) => {
    if (ev.key === CASES_KEY) {
      listener(readCasesInternal());
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function generateCaseRef(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `SURA-${year}-${suffix}`;
}

export function generateDocId(prefix: string): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return sanitizeId(`${prefix}_${Date.now()}_${hex}`);
}

export async function sha256Short(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function isUserAdmin(): boolean {
  const session = loadStoredDemoSession();
  return session?.role === 'admin';
}

export async function ensureUserProfile(preferredLang: Language = 'en'): Promise<UserProfile> {
  const session = loadStoredDemoSession();
  const now = new Date().toISOString();
  return {
    uid: session?.accountId || 'acct_pilgrim',
    displayName: session?.displayNameEn || 'Demo User',
    workspaceRole:
      session?.role === 'provider_rep'
        ? 'provider'
        : session?.role === 'pilgrim'
          ? 'pilgrim'
          : 'operator',
    preferredLang,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateUserPreferences(
  _updates: Partial<Pick<UserProfile, 'workspaceRole' | 'preferredLang' | 'assignedProviderId'>>,
): Promise<void> {
  // Preferences are managed in-session in prototype demo mode.
}

export async function loadReferenceCatalogs(): Promise<{
  providers: ServiceProvider[];
  obligations: ServiceObligation[];
  policies: EscalationPolicy[];
}> {
  const storedPolicies = readJson<EscalationPolicy[]>(POLICIES_KEY, []);
  return {
    providers: SIMULATED_PROVIDERS,
    obligations: SIMULATED_OBLIGATIONS,
    policies: storedPolicies.length > 0 ? storedPolicies : SIMULATED_ESCALATION_POLICIES,
  };
}

export async function seedSampleEnvironment(): Promise<{ seededCount: number }> {
  const actor = getCurrentActor();
  const seedCases = buildSeedCases('acct_pilgrim');
  const existing = readCasesInternal();
  const seedIds = new Set(seedCases.map((c) => c.id));
  const preservedUserCases = existing.filter((c) => !seedIds.has(c.id));
  const merged = [...preservedUserCases, ...seedCases];

  const eventsMap = readJson<Record<string, CaseEvent[]>>(EVENTS_KEY, {});
  for (const c of seedCases) {
    eventsMap[c.id] = [
      {
        id: sanitizeId(`ev_init_${c.id}`),
        caseId: c.id,
        actorUid: actor.uid,
        actorRole: 'system',
        actorLabel: 'SURA Sample Seed',
        actionType: 'received',
        summaryAr: `تم تحميل الحالة التجريبية ${c.caseRef} ضمن بيانات المحاكاة.`,
        summaryEn: `Simulated sample case ${c.caseRef} loaded into workspace.`,
        createdAt: c.createdAt,
      },
    ];
  }
  writeJson(EVENTS_KEY, eventsMap);
  saveCasesInternal(merged);
  return { seededCount: seedCases.length };
}

export async function createCaseFromAnalysis(params: {
  description: string;
  sourceLanguage: Language;
  intakeChannel: IntakeChannel;
  analysis: AiAnalysisResult;
  locationHint?: string;
  contactName?: string;
  contactPhone?: string;
  providers: ServiceProvider[];
  obligations: ServiceObligation[];
  attachSamplePhoto?: boolean;
  uploadedFile?: {
    file: File;
    checksum: string;
  } | null;
}): Promise<OperationalCase> {
  const actor = getCurrentActor();
  const caseId = generateDocId('case');
  const caseRef = generateCaseRef();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const matchedProvider = params.providers.find(
    (p) => p.id === params.analysis.suggestedProviderId,
  );
  const matchedObligation = params.obligations.find(
    (o) => o.id === params.analysis.matchedObligationId,
  );

  const slaHours =
    matchedObligation?.slaHours ??
    (params.analysis.urgency === 'critical'
      ? 1
      : params.analysis.urgency === 'high'
        ? 4
        : params.analysis.urgency === 'medium'
          ? 8
          : 24);

  const newCase: OperationalCase = {
    id: caseId,
    caseRef,
    reporterUid: actor.uid,
    titleAr: (params.analysis.titleAr || 'بلاغ خدمة جديد').slice(0, 240),
    titleEn: (params.analysis.titleEn || 'New Service Report').slice(0, 240),
    description: params.description.trim().slice(0, 4000),
    sourceLanguage: params.sourceLanguage,
    intakeChannel: params.intakeChannel,
    category: params.analysis.category,
    subCategory: (params.analysis.subCategory || '').slice(0, 120),
    area: (params.locationHint?.trim() || params.analysis.area || 'Makkah').slice(0, 120),
    locationDetail: (params.analysis.locationDetail || '').slice(0, 240),
    urgency: params.analysis.urgency,
    status: matchedProvider ? 'assigned' : 'classified',
    providerId: matchedProvider?.id || '',
    providerNameAr: matchedProvider?.nameAr || '',
    providerNameEn: matchedProvider?.nameEn || '',
    obligationId: matchedObligation?.id || '',
    obligationCode: matchedObligation?.code || '',
    slaHours,
    slaDeadlineMs: nowMs + slaHours * 3600 * 1000,
    assignedOperatorLabel: matchedProvider ? 'Operations Triage Desk' : 'Pending Operator Assignment',
    aiSummaryAr: (params.analysis.summaryAr || '').slice(0, 1200),
    aiSummaryEn: (params.analysis.summaryEn || '').slice(0, 1200),
    priorityRationale: (params.analysis.priorityRationale || '').slice(0, 800),
    duplicateOfCaseId: params.analysis.possibleDuplicateCaseId || '',
    escalationLevel: 0,
    isSimulated: true,
    isDemoSandbox: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  appendCaseEvent(caseId, {
    id: generateDocId('ev_recv'),
    caseId,
    actorUid: actor.uid,
    actorRole: 'pilgrim',
    actorLabel: (params.contactName || actor.label).slice(0, 120),
    actionType: 'received',
    summaryAr: `تم استلام البلاغ وتسجيله بالرقم المرجعي ${caseRef}.`,
    summaryEn: `Report received and registered under reference ${caseRef}.`,
    createdAt: new Date(nowMs).toISOString(),
  });

  appendCaseEvent(caseId, {
    id: generateDocId('ev_ai'),
    caseId,
    actorUid: actor.uid,
    actorRole: 'ai_assistant',
    actorLabel: 'SURA AI Triage (Advisory)',
    actionType: 'ai_analyzed',
    summaryAr: `تم تصنيف البلاغ (${newCase.category}) وتقدير الأولوية (${newCase.urgency}) بشكل استرشادي.`,
    summaryEn: `Advisory classification: ${newCase.category} · priority ${newCase.urgency}.`,
    createdAt: new Date(nowMs + 10).toISOString(),
  });

  if (matchedProvider) {
    appendCaseEvent(caseId, {
      id: generateDocId('ev_asgn'),
      caseId,
      actorUid: actor.uid,
      actorRole: 'system',
      actorLabel: 'SURA Routing Engine',
      actionType: 'assigned',
      summaryAr: `تمت إحالة الحالة إلى ${matchedProvider.nameAr}${matchedObligation ? ` وفق النموذج ${matchedObligation.code} (${slaHours} ساعة)` : ''}.`,
      summaryEn: `Assigned to ${matchedProvider.nameEn}${matchedObligation ? ` under sample SLA ${matchedObligation.code} (${slaHours}h)` : ''}.`,
      createdAt: new Date(nowMs + 20).toISOString(),
    });
  }

  if (params.attachSamplePhoto) {
    appendCaseEvidence(caseId, {
      id: generateDocId('evid_sample'),
      caseId,
      uploadedByUid: actor.uid,
      uploadedByRole: 'pilgrim',
      fileName: 'hotel_room_thermostat_sample.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 184320,
      sha256Short: 'demo-asset-sample',
      caption: 'Sample thermostat photograph attached for demonstration.',
      sampleAssetPath: SAMPLE_HOTEL_EVIDENCE_IMAGE,
      createdAt: nowIso,
    });
  }

  if (params.uploadedFile) {
    appendCaseEvidence(caseId, {
      id: generateDocId('evid_file'),
      caseId,
      uploadedByUid: actor.uid,
      uploadedByRole: 'pilgrim',
      fileName: params.uploadedFile.file.name.slice(0, 180),
      mimeType: (params.uploadedFile.file.type || 'application/octet-stream').slice(0, 100),
      sizeBytes: params.uploadedFile.file.size,
      sha256Short: params.uploadedFile.checksum,
      caption: 'Supporting attachment submitted with complaint.',
      createdAt: nowIso,
    });
  }

  const next = [newCase, ...readCasesInternal()];
  saveCasesInternal(next);
  return newCase;
}

function patchCase(
  caseId: string,
  updater: (existing: OperationalCase) => OperationalCase,
): OperationalCase {
  const list = readCasesInternal();
  let updated: OperationalCase | null = null;
  const next = list.map((item) => {
    if (item.id === caseId) {
      updated = updater(item);
      return updated;
    }
    return item;
  });
  if (!updated) throw new Error('Case not found.');
  saveCasesInternal(next);
  return updated;
}

export async function submitProviderResponse(params: {
  caseItem: OperationalCase;
  responseText: string;
  providerLabel: string;
  evidenceCaption?: string;
  attachSamplePhoto?: boolean;
  uploadedFile?: { file: File; checksum: string } | null;
}): Promise<void> {
  const actor = getCurrentActor();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  appendCaseEvent(params.caseItem.id, {
    id: generateDocId('ev_prov'),
    caseId: params.caseItem.id,
    actorUid: actor.uid,
    actorRole: 'provider',
    actorLabel: params.providerLabel.slice(0, 120),
    actionType: 'provider_responded',
    summaryAr: 'قدّم مزود الخدمة رداً تصحيحياً وأحيلت الحالة للتحقق التشغيلي.',
    summaryEn: 'Service provider submitted corrective response; moved to verification.',
    createdAt: nowIso,
  });

  if (params.attachSamplePhoto) {
    appendCaseEvidence(params.caseItem.id, {
      id: generateDocId('evid_prov_sample'),
      caseId: params.caseItem.id,
      uploadedByUid: actor.uid,
      uploadedByRole: 'provider',
      fileName: 'provider_inspection_thermostat.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 184320,
      sha256Short: 'demo-inspection-sample',
      caption: (params.evidenceCaption || 'Post-inspection thermostat reading (sample)').slice(0, 400),
      sampleAssetPath: SAMPLE_HOTEL_EVIDENCE_IMAGE,
      createdAt: nowIso,
    });
  }

  if (params.uploadedFile) {
    appendCaseEvidence(params.caseItem.id, {
      id: generateDocId('evid_prov_file'),
      caseId: params.caseItem.id,
      uploadedByUid: actor.uid,
      uploadedByRole: 'provider',
      fileName: params.uploadedFile.file.name.slice(0, 180),
      mimeType: (params.uploadedFile.file.type || 'application/octet-stream').slice(0, 100),
      sizeBytes: params.uploadedFile.file.size,
      sha256Short: params.uploadedFile.checksum,
      caption: (params.evidenceCaption || 'Provider corrective action evidence').slice(0, 400),
      createdAt: nowIso,
    });
  }

  patchCase(params.caseItem.id, (existing) => ({
    ...existing,
    status: 'verification',
    providerResponseText: params.responseText.trim().slice(0, 2500),
    providerRespondedAtMs: nowMs,
    updatedAt: nowIso,
  }));
}

export async function verifyAndResolveCase(params: {
  caseItem: OperationalCase;
  resolutionNote: string;
}): Promise<void> {
  const actor = getCurrentActor();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  appendCaseEvent(params.caseItem.id, {
    id: generateDocId('ev_res'),
    caseId: params.caseItem.id,
    actorUid: actor.uid,
    actorRole: 'operator',
    actorLabel: actor.label,
    actionType: 'resolved',
    summaryAr: `تم التحقق من المعالجة وإغلاق الحالة: ${params.resolutionNote.trim().slice(0, 300)}`,
    summaryEn: `Resolution verified and case closed: ${params.resolutionNote.trim().slice(0, 300)}`,
    createdAt: nowIso,
  });

  patchCase(params.caseItem.id, (existing) => ({
    ...existing,
    status: 'resolved',
    resolutionSummary: params.resolutionNote.trim().slice(0, 2000),
    resolvedAtMs: nowMs,
    updatedAt: nowIso,
  }));
}

export async function escalateCase(params: {
  caseItem: OperationalCase;
  reason: string;
}): Promise<void> {
  const actor = getCurrentActor();
  const nowIso = new Date().toISOString();
  const nextLevel = Math.min((params.caseItem.escalationLevel || 0) + 1, 3);

  appendCaseEvent(params.caseItem.id, {
    id: generateDocId('ev_esc'),
    caseId: params.caseItem.id,
    actorUid: actor.uid,
    actorRole: 'operator',
    actorLabel: actor.label,
    actionType: 'escalated',
    summaryAr: `تم تصعيد الحالة إلى المستوى ${nextLevel}: ${params.reason.trim().slice(0, 300)}`,
    summaryEn: `Case escalated to level ${nextLevel}: ${params.reason.trim().slice(0, 300)}`,
    createdAt: nowIso,
  });

  patchCase(params.caseItem.id, (existing) => ({
    ...existing,
    status: 'escalated',
    escalationLevel: nextLevel,
    escalationReason: params.reason.trim().slice(0, 1000),
    updatedAt: nowIso,
  }));
}

export async function reassignCaseProvider(params: {
  caseItem: OperationalCase;
  provider: ServiceProvider;
}): Promise<void> {
  const actor = getCurrentActor();
  const nowIso = new Date().toISOString();

  appendCaseEvent(params.caseItem.id, {
    id: generateDocId('ev_re'),
    caseId: params.caseItem.id,
    actorUid: actor.uid,
    actorRole: 'operator',
    actorLabel: actor.label,
    actionType: 'assigned',
    summaryAr: `تم إسناد الحالة إلى ${params.provider.nameAr}.`,
    summaryEn: `Case assigned to ${params.provider.nameEn}.`,
    createdAt: nowIso,
  });

  patchCase(params.caseItem.id, (existing) => ({
    ...existing,
    status:
      existing.status === 'classified' || existing.status === 'received'
        ? 'assigned'
        : existing.status,
    providerId: params.provider.id,
    providerNameAr: params.provider.nameAr,
    providerNameEn: params.provider.nameEn,
    updatedAt: nowIso,
  }));
}

export async function flagCaseOverdue(caseItem: OperationalCase): Promise<void> {
  const actor = getCurrentActor();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  appendCaseEvent(caseItem.id, {
    id: generateDocId('ev_sla'),
    caseId: caseItem.id,
    actorUid: actor.uid,
    actorRole: 'system',
    actorLabel: 'SLA Monitor (Simulation)',
    actionType: 'sla_flagged',
    summaryAr: 'تم رصد تجاوز تجريبي لمهلة SLA وإخطار مشغل العمليات.',
    summaryEn: 'Simulated SLA breach flagged and operator notified for escalation review.',
    createdAt: nowIso,
  });

  patchCase(caseItem.id, (existing) => ({
    ...existing,
    slaDeadlineMs: nowMs - 35 * 60 * 1000,
    updatedAt: nowIso,
  }));
}

export async function confirmGuestResolution(
  caseItem: OperationalCase,
  confirmed: boolean,
): Promise<void> {
  const actor = getCurrentActor();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (confirmed) {
    appendCaseEvent(caseItem.id, {
      id: generateDocId('ev_gok'),
      caseId: caseItem.id,
      actorUid: actor.uid,
      actorRole: 'pilgrim',
      actorLabel: actor.label,
      actionType: 'resolved',
      summaryAr: 'أكّد ضيف الرحمن وصول الحل وأُغلق البلاغ نهائياً.',
      summaryEn: 'Pilgrim confirmed resolution received; case closed.',
      createdAt: nowIso,
    });
    patchCase(caseItem.id, (existing) => ({
      ...existing,
      status: 'resolved',
      resolutionSummary: 'Guest confirmed resolution received and case closed.',
      resolvedAtMs: nowMs,
      updatedAt: nowIso,
    }));
  } else {
    const nextLevel = Math.min((caseItem.escalationLevel || 0) + 1, 3);
    appendCaseEvent(caseItem.id, {
      id: generateDocId('ev_gno'),
      caseId: caseItem.id,
      actorUid: actor.uid,
      actorRole: 'pilgrim',
      actorLabel: actor.label,
      actionType: 'escalated',
      summaryAr: 'أفاد ضيف الرحمن بعدم وصول الحل، وتم تصعيد البلاغ تلقائياً للمشرف.',
      summaryEn: 'Pilgrim reported resolution was not received; escalated to Supervisor.',
      createdAt: nowIso,
    });
    patchCase(caseItem.id, (existing) => ({
      ...existing,
      status: 'escalated',
      escalationLevel: nextLevel,
      escalationReason: 'Pilgrim reported the issue was not resolved.',
      updatedAt: nowIso,
    }));
  }
}

export async function fetchCaseDetails(caseId: string): Promise<{
  events: CaseEvent[];
  evidence: CaseEvidence[];
}> {
  const eventsMap = readJson<Record<string, CaseEvent[]>>(EVENTS_KEY, {});
  const evidenceMap = readJson<Record<string, CaseEvidence[]>>(EVIDENCE_KEY, {});
  return {
    events: (eventsMap[caseId] || []).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    ),
    evidence: evidenceMap[caseId] || [],
  };
}

export function saveEscalationPolicyLocal(policy: EscalationPolicy): Promise<void> {
  const current = readJson<EscalationPolicy[]>(POLICIES_KEY, SIMULATED_ESCALATION_POLICIES);
  const next = current.map((p) =>
    p.id === policy.id ? { ...policy, updatedAt: new Date().toISOString() } : p,
  );
  writeJson(POLICIES_KEY, next);
  return Promise.resolve();
}

export type { CaseCategory, CaseUrgency, WorkspaceRole };
