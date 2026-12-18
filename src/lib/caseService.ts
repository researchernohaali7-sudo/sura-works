import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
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

export const ADMIN_BOOTSTRAP_EMAIL = 'researchernohaali7@gmail.com';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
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
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  return user.email === ADMIN_BOOTSTRAP_EMAIL;
}

export async function ensureUserProfile(preferredLang: Language = 'en'): Promise<UserProfile> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required');
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const now = new Date().toISOString();
    const profile: UserProfile = {
      uid: user.uid,
      displayName: (user.displayName || 'SURA User').slice(0, 120),
      workspaceRole: isUserAdmin() ? 'operator' : 'pilgrim',
      preferredLang,
      createdAt: now,
      updatedAt: now,
    };
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', user.uid), profile);
    batch.set(doc(db, 'users', user.uid, 'private', 'info'), {
      uid: user.uid,
      email: (user.email || '').slice(0, 200),
      phone: '',
      updatedAt: now,
    });
    await batch.commit();
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  updates: Partial<Pick<UserProfile, 'workspaceRole' | 'preferredLang' | 'assignedProviderId'>>,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `users/${user.uid}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };
    if (updates.workspaceRole) payload.workspaceRole = updates.workspaceRole;
    if (updates.preferredLang) payload.preferredLang = updates.preferredLang;
    if (updates.assignedProviderId !== undefined) {
      payload.assignedProviderId = updates.assignedProviderId.slice(0, 128);
    }
    await updateDoc(doc(db, 'users', user.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadReferenceCatalogs(): Promise<{
  providers: ServiceProvider[];
  obligations: ServiceObligation[];
  policies: EscalationPolicy[];
}> {
  try {
    const [provSnap, oblSnap, polSnap] = await Promise.all([
      getDocs(query(collection(db, 'providers'), limit(30))),
      getDocs(query(collection(db, 'obligations'), limit(40))),
      getDocs(query(collection(db, 'escalationPolicies'), limit(20))),
    ]);

    const providers = provSnap.empty
      ? SIMULATED_PROVIDERS
      : provSnap.docs.map((d) => d.data() as ServiceProvider);
    const obligations = oblSnap.empty
      ? SIMULATED_OBLIGATIONS
      : oblSnap.docs.map((d) => d.data() as ServiceObligation);
    const policies = polSnap.empty
      ? SIMULATED_ESCALATION_POLICIES
      : polSnap.docs.map((d) => d.data() as EscalationPolicy);

    return { providers, obligations, policies };
  } catch {
    // Reference catalogs gracefully use read-only simulated sample definitions when rules restrict unseeded reads
    return {
      providers: SIMULATED_PROVIDERS,
      obligations: SIMULATED_OBLIGATIONS,
      policies: SIMULATED_ESCALATION_POLICIES,
    };
  }
}

export async function seedSampleEnvironment(): Promise<{ seededCount: number }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required');

  const path = 'meta/demo_seed';
  try {
    const batch = writeBatch(db);
    const nowIso = new Date().toISOString();

    if (isUserAdmin()) {
      for (const provider of SIMULATED_PROVIDERS) {
        batch.set(doc(db, 'providers', provider.id), provider, { merge: true });
      }
      for (const obligation of SIMULATED_OBLIGATIONS) {
        batch.set(doc(db, 'obligations', obligation.id), obligation, { merge: true });
      }
      for (const policy of SIMULATED_ESCALATION_POLICIES) {
        batch.set(doc(db, 'escalationPolicies', policy.id), policy, { merge: true });
      }
      batch.set(doc(db, 'meta', 'demo_seed'), {
        id: 'demo_seed',
        seededByUid: user.uid,
        seededAt: nowIso,
      });
    }

    const seedCases = buildSeedCases(user.uid);
    for (const c of seedCases) {
      batch.set(doc(db, 'cases', c.id), c);
      const evId = sanitizeId(`ev_init_${c.id}`);
      batch.set(doc(db, 'cases', c.id, 'events', evId), {
        id: evId,
        caseId: c.id,
        actorUid: user.uid,
        actorRole: 'system',
        actorLabel: 'SURA Sample Seed',
        actionType: 'received',
        summaryAr: `تم تحميل الحالة التجريبية ${c.caseRef} ضمن بيانات المحاكاة.`,
        summaryEn: `Simulated sample case ${c.caseRef} loaded into workspace.`,
        createdAt: c.createdAt,
      } satisfies CaseEvent);
    }

    await batch.commit();
    return { seededCount: seedCases.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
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
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required');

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
    reporterUid: user.uid,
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

  const batch = writeBatch(db);
  batch.set(doc(db, 'cases', caseId), newCase);

  // Isolated PII contact document (owner or admin only)
  batch.set(doc(db, 'cases', caseId, 'private', 'contact'), {
    caseId,
    reporterUid: user.uid,
    contactName: (params.contactName || user.displayName || '').slice(0, 120),
    contactPhone: (params.contactPhone || '').slice(0, 40),
    contactEmail: (user.email || '').slice(0, 200),
    createdAt: nowIso,
  });

  // Append-only lifecycle audit trail events
  const ev1 = generateDocId('ev_recv');
  batch.set(doc(db, 'cases', caseId, 'events', ev1), {
    id: ev1,
    caseId,
    actorUid: user.uid,
    actorRole: 'pilgrim',
    actorLabel: (params.contactName || user.displayName || 'Pilgrim Reporter').slice(0, 120),
    actionType: 'received',
    summaryAr: `تم استلام البلاغ وتسجيله بالرقم المرجعي ${caseRef}.`,
    summaryEn: `Report received and registered under reference ${caseRef}.`,
    createdAt: new Date(nowMs).toISOString(),
  } satisfies CaseEvent);

  const ev2 = generateDocId('ev_ai');
  batch.set(doc(db, 'cases', caseId, 'events', ev2), {
    id: ev2,
    caseId,
    actorUid: user.uid,
    actorRole: 'ai_assistant',
    actorLabel: 'SURA AI Triage (Advisory)',
    actionType: 'ai_analyzed',
    summaryAr: `تم تصنيف البلاغ (${newCase.category}) وتقدير الأولوية (${newCase.urgency}) بشكل استرشادي.`,
    summaryEn: `Advisory classification: ${newCase.category} · priority ${newCase.urgency}.`,
    createdAt: new Date(nowMs + 10).toISOString(),
  } satisfies CaseEvent);

  if (matchedProvider) {
    const ev3 = generateDocId('ev_asgn');
    batch.set(doc(db, 'cases', caseId, 'events', ev3), {
      id: ev3,
      caseId,
      actorUid: user.uid,
      actorRole: 'system',
      actorLabel: 'SURA Routing Engine',
      actionType: 'assigned',
      summaryAr: `تمت إحالة الحالة إلى ${matchedProvider.nameAr}${matchedObligation ? ` وفق النموذج ${matchedObligation.code} (${slaHours} ساعة)` : ''}.`,
      summaryEn: `Assigned to ${matchedProvider.nameEn}${matchedObligation ? ` under sample SLA ${matchedObligation.code} (${slaHours}h)` : ''}.`,
      createdAt: new Date(nowMs + 20).toISOString(),
    } satisfies CaseEvent);
  }

  if (params.attachSamplePhoto) {
    const evidId = generateDocId('evid_sample');
    batch.set(doc(db, 'cases', caseId, 'evidence', evidId), {
      id: evidId,
      caseId,
      uploadedByUid: user.uid,
      uploadedByRole: 'pilgrim',
      fileName: 'hotel_room_thermostat_sample.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 184320,
      sha256Short: 'demo-asset-sample',
      caption: 'Sample thermostat photograph attached for demonstration.',
      sampleAssetPath: SAMPLE_HOTEL_EVIDENCE_IMAGE,
      createdAt: nowIso,
    } satisfies CaseEvidence);
  }

  if (params.uploadedFile) {
    const evidId = generateDocId('evid_file');
    batch.set(doc(db, 'cases', caseId, 'evidence', evidId), {
      id: evidId,
      caseId,
      uploadedByUid: user.uid,
      uploadedByRole: 'pilgrim',
      fileName: params.uploadedFile.file.name.slice(0, 180),
      mimeType: (params.uploadedFile.file.type || 'application/octet-stream').slice(0, 100),
      sizeBytes: params.uploadedFile.file.size,
      sha256Short: params.uploadedFile.checksum,
      caption: 'Supporting attachment submitted with complaint.',
      createdAt: nowIso,
    } satisfies CaseEvidence);
  }

  try {
    await batch.commit();
    return newCase;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `cases/${caseId}`);
  }
}

export async function submitProviderResponse(params: {
  caseItem: OperationalCase;
  responseText: string;
  providerLabel: string;
  evidenceCaption?: string;
  attachSamplePhoto?: boolean;
  uploadedFile?: { file: File; checksum: string } | null;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required');

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const caseRef = doc(db, 'cases', params.caseItem.id);
  const batch = writeBatch(db);

  batch.update(caseRef, {
    status: 'verification',
    providerResponseText: params.responseText.trim().slice(0, 2500),
    providerRespondedAtMs: nowMs,
    updatedAt: nowIso,
  });

  const evId = generateDocId('ev_prov');
  batch.set(doc(db, 'cases', params.caseItem.id, 'events', evId), {
    id: evId,
    caseId: params.caseItem.id,
    actorUid: user.uid,
    actorRole: 'provider',
    actorLabel: params.providerLabel.slice(0, 120),
    actionType: 'provider_responded',
    summaryAr: `قدّم مزود الخدمة رداً تصحيحياً وأحيلت الحالة للتحقق التشغيلي.`,
    summaryEn: `Service provider submitted corrective response; moved to verification.`,
    createdAt: nowIso,
  } satisfies CaseEvent);

  if (params.attachSamplePhoto) {
    const evidId = generateDocId('evid_prov_sample');
    batch.set(doc(db, 'cases', params.caseItem.id, 'evidence', evidId), {
      id: evidId,
      caseId: params.caseItem.id,
      uploadedByUid: user.uid,
      uploadedByRole: 'provider',
      fileName: 'provider_inspection_thermostat.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 184320,
      sha256Short: 'demo-inspection-sample',
      caption: (params.evidenceCaption || 'Post-inspection thermostat reading (sample)').slice(0, 400),
      sampleAssetPath: SAMPLE_HOTEL_EVIDENCE_IMAGE,
      createdAt: nowIso,
    } satisfies CaseEvidence);
  }

  if (params.uploadedFile) {
    const evidId = generateDocId('evid_prov_file');
    batch.set(doc(db, 'cases', params.caseItem.id, 'evidence', evidId), {
      id: evidId,
      caseId: params.caseItem.id,
      uploadedByUid: user.uid,
      uploadedByRole: 'provider',
      fileName: params.uploadedFile.file.name.slice(0, 180),
      mimeType: (params.uploadedFile.file.type || 'application/octet-stream').slice(0, 100),
      sizeBytes: params.uploadedFile.file.size,
      sha256Short: params.uploadedFile.checksum,
      caption: (params.evidenceCaption || 'Provider corrective action evidence').slice(0, 400),
      createdAt: nowIso,
    } satisfies CaseEvidence);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cases/${params.caseItem.id}`);
  }
}

export async function verifyAndResolveCase(params: {
  caseItem: OperationalCase;
  resolutionNote: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required');

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const batch = writeBatch(db);

  batch.update(doc(db, 'cases', params.caseItem.id), {
    status: 'resolved',
    resolutionSummary: params.resolutionNote.trim().slice(0, 2000),
    resolvedAtMs: nowMs,
    updatedAt: nowIso,
  });

  const evId = generateDocId('ev_res');
  batch.set(doc(db, 'cases', params.caseItem.id, 'events', evId), {
    id: evId,
    caseId: params.caseItem.id,
    actorUid: user.uid,
    actorRole: 'operator',
    actorLabel: (user.displayName || 'Operations Supervisor').slice(0, 120),
    actionType: 'resolved',
    summaryAr: `تم التحقق من المعالجة وإغلاق الحالة: ${params.resolutionNote.trim().slice(0, 300)}`,
    summaryEn: `Resolution verified and case closed: ${params.resolutionNote.trim().slice(0, 300)}`,
    createdAt: nowIso,
  } satisfies CaseEvent);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cases/${params.caseItem.id}`);
  }
}

export async function escalateCase(params: {
  caseItem: OperationalCase;
  reason: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required');

  const nowIso = new Date().toISOString();
  const nextLevel = Math.min((params.caseItem.escalationLevel || 0) + 1, 3);
  const batch = writeBatch(db);

  batch.update(doc(db, 'cases', params.caseItem.id), {
    status: 'escalated',
    escalationLevel: nextLevel,
    escalationReason: params.reason.trim().slice(0, 1000),
    updatedAt: nowIso,
  });

  const evId = generateDocId('ev_esc');
  batch.set(doc(db, 'cases', params.caseItem.id, 'events', evId), {
    id: evId,
    caseId: params.caseItem.id,
    actorUid: user.uid,
    actorRole: 'operator',
    actorLabel: (user.displayName || 'Operations Supervisor').slice(0, 120),
    actionType: 'escalated',
    summaryAr: `تم تصعيد الحالة إلى المستوى ${nextLevel}: ${params.reason.trim().slice(0, 300)}`,
    summaryEn: `Case escalated to level ${nextLevel}: ${params.reason.trim().slice(0, 300)}`,
    createdAt: nowIso,
  } satisfies CaseEvent);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cases/${params.caseItem.id}`);
  }
}

export async function reassignCaseProvider(params: {
  caseItem: OperationalCase;
  provider: ServiceProvider;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required');

  const nowIso = new Date().toISOString();
  const batch = writeBatch(db);

  batch.update(doc(db, 'cases', params.caseItem.id), {
    status: params.caseItem.status === 'classified' || params.caseItem.status === 'received' ? 'assigned' : params.caseItem.status,
    providerId: params.provider.id,
    providerNameAr: params.provider.nameAr,
    providerNameEn: params.provider.nameEn,
    updatedAt: nowIso,
  });

  const evId = generateDocId('ev_re');
  batch.set(doc(db, 'cases', params.caseItem.id, 'events', evId), {
    id: evId,
    caseId: params.caseItem.id,
    actorUid: user.uid,
    actorRole: 'operator',
    actorLabel: (user.displayName || 'Operations Supervisor').slice(0, 120),
    actionType: 'assigned',
    summaryAr: `تم إسناد الحالة إلى ${params.provider.nameAr}.`,
    summaryEn: `Case assigned to ${params.provider.nameEn}.`,
    createdAt: nowIso,
  } satisfies CaseEvent);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cases/${params.caseItem.id}`);
  }
}

export async function flagCaseOverdue(caseItem: OperationalCase): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required');

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const batch = writeBatch(db);

  batch.update(doc(db, 'cases', caseItem.id), {
    slaDeadlineMs: nowMs - 35 * 60 * 1000,
    updatedAt: nowIso,
  });

  const evId = generateDocId('ev_sla');
  batch.set(doc(db, 'cases', caseItem.id, 'events', evId), {
    id: evId,
    caseId: caseItem.id,
    actorUid: user.uid,
    actorRole: 'system',
    actorLabel: 'SLA Monitor (Simulation)',
    actionType: 'sla_flagged',
    summaryAr: 'تم رصد تجاوز تجريبي لمهلة SLA وإخطار مشغل العمليات.',
    summaryEn: 'Simulated SLA breach flagged and operator notified for escalation review.',
    createdAt: nowIso,
  } satisfies CaseEvent);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cases/${caseItem.id}`);
  }
}

export async function confirmGuestResolution(
  caseItem: OperationalCase,
  confirmed: boolean,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required');

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const batch = writeBatch(db);

  if (confirmed) {
    batch.update(doc(db, 'cases', caseItem.id), {
      status: 'resolved',
      resolutionSummary: 'Guest confirmed resolution received and case closed.',
      resolvedAtMs: nowMs,
      updatedAt: nowIso,
    });
    const evId = generateDocId('ev_gok');
    batch.set(doc(db, 'cases', caseItem.id, 'events', evId), {
      id: evId,
      caseId: caseItem.id,
      actorUid: user.uid,
      actorRole: 'pilgrim',
      actorLabel: (user.displayName || 'Guest of Allah').slice(0, 120),
      actionType: 'resolved',
      summaryAr: 'أكّد ضيف الرحمن وصول الحل وأُغلق البلاغ نهائياً.',
      summaryEn: 'Pilgrim confirmed resolution received; case closed.',
      createdAt: nowIso,
    } satisfies CaseEvent);
  } else {
    const nextLevel = Math.min((caseItem.escalationLevel || 0) + 1, 3);
    batch.update(doc(db, 'cases', caseItem.id), {
      status: 'escalated',
      escalationLevel: nextLevel,
      escalationReason: 'Pilgrim reported the issue was not resolved.',
      updatedAt: nowIso,
    });
    const evId = generateDocId('ev_gno');
    batch.set(doc(db, 'cases', caseItem.id, 'events', evId), {
      id: evId,
      caseId: caseItem.id,
      actorUid: user.uid,
      actorRole: 'pilgrim',
      actorLabel: (user.displayName || 'Guest of Allah').slice(0, 120),
      actionType: 'escalated',
      summaryAr: 'أفاد ضيف الرحمن بعدم وصول الحل، وتم تصعيد البلاغ تلقائياً للمشرف.',
      summaryEn: 'Pilgrim reported resolution was not received; escalated to Supervisor.',
      createdAt: nowIso,
    } satisfies CaseEvent);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cases/${caseItem.id}`);
  }
}

export async function fetchCaseDetails(caseId: string): Promise<{
  events: CaseEvent[];
  evidence: CaseEvidence[];
}> {
  try {
    const [eventsSnap, evidSnap] = await Promise.all([
      getDocs(
        query(collection(db, 'cases', caseId, 'events'), orderBy('createdAt', 'asc'), limit(100)),
      ),
      getDocs(
        query(collection(db, 'cases', caseId, 'evidence'), orderBy('createdAt', 'asc'), limit(50)),
      ),
    ]);
    return {
      events: eventsSnap.docs.map((d) => d.data() as CaseEvent),
      evidence: evidSnap.docs.map((d) => d.data() as CaseEvidence),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `cases/${caseId}/events`);
  }
}

export function saveEscalationPolicyLocal(policy: EscalationPolicy): Promise<void> {
  if (!isUserAdmin()) return Promise.resolve();
  return setDoc(doc(db, 'escalationPolicies', policy.id), {
    ...policy,
    updatedAt: new Date().toISOString(),
  }).catch((error) => handleFirestoreError(error, OperationType.UPDATE, `escalationPolicies/${policy.id}`));
}

export type { CaseCategory, CaseUrgency, WorkspaceRole };
