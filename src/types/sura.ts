export type Language = 'en' | 'ar';
export type WorkspaceRole = 'pilgrim' | 'operator' | 'provider';

export type CaseCategory =
  | 'accommodation'
  | 'transport'
  | 'catering'
  | 'guidance'
  | 'sanitation'
  | 'medical'
  | 'safety'
  | 'other';

export type CaseUrgency = 'critical' | 'high' | 'medium' | 'low';

export type CaseStatus =
  | 'received'
  | 'ai_analyzed'
  | 'classified'
  | 'assigned'
  | 'provider_response'
  | 'verification'
  | 'resolved'
  | 'escalated';

export type IntakeChannel =
  | 'web_text'
  | 'voice'
  | 'simulated_nusuk'
  | 'simulated_1966'
  | 'simulated_tawakkalna';

export type EventActionType =
  | 'received'
  | 'ai_analyzed'
  | 'classified'
  | 'assigned'
  | 'provider_responded'
  | 'evidence_added'
  | 'verified'
  | 'resolved'
  | 'escalated'
  | 'sla_flagged'
  | 'note_added';

export const CASE_REF_REGEX = /^SURA-[0-9]{4}-[A-Z0-9]{4,8}$/;
export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export interface UserProfile {
  uid: string;
  displayName: string;
  workspaceRole: WorkspaceRole;
  assignedProviderId?: string;
  preferredLang: Language;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceProvider {
  id: string;
  nameAr: string;
  nameEn: string;
  category: CaseCategory;
  primaryArea: string;
  contactDeskLabel: string;
  licenseCodeLabel: string;
  isSimulated: boolean;
  active: boolean;
  createdAt: string;
}

export interface ServiceObligation {
  id: string;
  code: string;
  category: CaseCategory;
  titleAr: string;
  titleEn: string;
  clauseSummaryAr: string;
  clauseSummaryEn: string;
  slaHours: number;
  severityDefault: CaseUrgency;
  isSimulated: boolean;
  createdAt: string;
}

export interface EscalationPolicy {
  id: string;
  nameAr: string;
  nameEn: string;
  urgency: CaseUrgency;
  warnAtPercent: number;
  level1AfterHoursOverdue: number;
  level2AfterHoursOverdue: number;
  actionLabelEn: string;
  actionLabelAr: string;
  isSimulated: boolean;
  updatedAt: string;
}

export interface OperationalCase {
  id: string;
  caseRef: string;
  reporterUid: string;
  titleAr: string;
  titleEn: string;
  description: string;
  sourceLanguage: Language;
  intakeChannel: IntakeChannel;
  category: CaseCategory;
  subCategory?: string;
  area: string;
  locationDetail?: string;
  urgency: CaseUrgency;
  status: CaseStatus;
  providerId?: string;
  providerNameAr?: string;
  providerNameEn?: string;
  obligationId?: string;
  obligationCode?: string;
  slaHours: number;
  slaDeadlineMs: number;
  assignedOperatorLabel?: string;
  aiSummaryAr?: string;
  aiSummaryEn?: string;
  priorityRationale?: string;
  duplicateOfCaseId?: string;
  providerResponseText?: string;
  providerRespondedAtMs?: number;
  resolutionSummary?: string;
  resolvedAtMs?: number;
  escalationLevel: number;
  escalationReason?: string;
  isSimulated: boolean;
  isDemoSandbox: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CasePrivateContact {
  caseId: string;
  reporterUid: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  nationality?: string;
  simulatedRef?: string;
  createdAt: string;
}

export interface CaseEvent {
  id: string;
  caseId: string;
  actorUid: string;
  actorRole: 'pilgrim' | 'ai_assistant' | 'operator' | 'provider' | 'system';
  actorLabel: string;
  actionType: EventActionType;
  summaryAr: string;
  summaryEn: string;
  createdAt: string;
}

export interface CaseEvidence {
  id: string;
  caseId: string;
  uploadedByUid: string;
  uploadedByRole: 'pilgrim' | 'provider' | 'operator';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256Short?: string;
  caption?: string;
  sampleAssetPath?: string;
  createdAt: string;
}

export interface AiAnalysisResult {
  titleAr: string;
  titleEn: string;
  category: CaseCategory;
  subCategory: string;
  area: string;
  locationDetail: string;
  urgency: CaseUrgency;
  priorityRationale: string;
  suggestedProviderId: string;
  matchedObligationId: string;
  possibleDuplicateCaseId: string;
  extractedFacts: string[];
  summaryAr: string;
  summaryEn: string;
  disclaimer: string;
}

export interface PatternInsight {
  title: string;
  area: string;
  severity: 'high' | 'medium' | 'low';
  observation: string;
  suggestedAction: string;
  relatedCaseRefs: string[];
}

export interface ProposedIntegration {
  id: string;
  nameEn: string;
  nameAr: string;
  channelType: string;
  descriptionEn: string;
  descriptionAr: string;
  statusEn: string;
  statusAr: string;
}

export type AppSection = 'home' | 'core' | 'model1' | 'model2' | 'comparison';

export type IdentityRole = 'pilgrim' | 'operator' | 'provider_rep' | 'supervisor' | 'admin';

export interface SimulatedAccountSummary {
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
  identityBadge: string;
  permissions?: string[];
}

export interface ActivationTraceStep {
  step: string;
  status: string;
  detail: string;
}

export interface IdentitySessionResponse {
  token: string;
  expiresAt: string;
  identity: SimulatedAccountSummary & { permissions: string[] };
  activationTrace: ActivationTraceStep[];
}

export interface SecurityAuditEntry {
  id: string;
  timestamp: string;
  actorAccountId: string;
  actorRole: string;
  action: string;
  resource: string;
  outcome: 'allowed' | 'denied';
  reason: string;
}

export interface RbacMatrixRow {
  role: IdentityRole;
  roleLabelEn: string;
  roleLabelAr: string;
  permissions: string[];
  scope: string;
}

