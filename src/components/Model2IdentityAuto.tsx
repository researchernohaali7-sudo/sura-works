import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  formatTimeRemaining,
  STATUS_LABELS,
} from '@/src/lib/i18n';
import { PROPOSED_INTEGRATIONS, SAMPLE_HOTEL_COMPLAINT_AR, SAMPLE_HOTEL_EVIDENCE_IMAGE } from '@/src/lib/sampleData';
import { createCaseFromAnalysis, submitProviderResponse, verifyAndResolveCase } from '@/src/lib/caseService';
import type {
  AiAnalysisResult,
  EscalationPolicy,
  IdentitySessionResponse,
  Language,
  OperationalCase,
  RbacMatrixRow,
  SecurityAuditEntry,
  ServiceObligation,
  ServiceProvider,
  SimulatedAccountSummary,
} from '@/src/types/sura';

interface Model2IdentityAutoProps {
  lang: Language;
  cases: OperationalCase[];
  providers: ServiceProvider[];
  obligations: ServiceObligation[];
  policies: EscalationPolicy[];
  currentUserUid?: string;
  initialAccountId?: string | null;
  onOpenCase: (caseItem: OperationalCase) => void;
  onUpdatePolicy: (policy: EscalationPolicy) => void;
  onToast: (message: string, kind?: 'success' | 'error') => void;
}

export function Model2IdentityAuto({
  lang,
  cases,
  providers,
  obligations,
  policies,
  currentUserUid,
  initialAccountId,
  onOpenCase,
  onUpdatePolicy,
  onToast,
}: Model2IdentityAutoProps) {
  const isRtl = lang === 'ar';

  const [accounts, setAccounts] = useState<SimulatedAccountSummary[]>([]);
  const [session, setSession] = useState<IdentitySessionResponse | null>(null);
  const [issuing, setIssuing] = useState<string | null>(null);

  // Server-enforced scoped case IDs
  const [allowedIds, setAllowedIds] = useState<string[]>([]);
  const [deniedCount, setDeniedCount] = useState<number>(0);
  const [scopeRule, setScopeRule] = useState<string>('');

  // Admin-only resources fetched with Bearer token
  const [auditLogs, setAuditLogs] = useState<SecurityAuditEntry[]>([]);
  const [rbacMatrix, setRbacMatrix] = useState<RbacMatrixRow[]>([]);
  const [probeResult, setProbeResult] = useState<{ status: number; message: string; allowed: boolean } | null>(null);

  // Pilgrim action state inside auto-activated Pilgrim workspace
  const [reportText, setReportText] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  // Provider/Operator response state
  const [respCaseId, setRespCaseId] = useState<string | null>(null);
  const [respText, setRespText] = useState('');
  const [respBusy, setRespBusy] = useState(false);

  useEffect(() => {
    fetch('/api/identity/accounts')
      .then((r) => r.json())
      .then((d: { accounts?: SimulatedAccountSummary[] }) => setAccounts(d.accounts || []))
      .catch(() => setAccounts([]));
  }, []);

  useEffect(() => {
    if (initialAccountId && accounts.some((a) => a.accountId === initialAccountId)) {
      void authenticateAccount(initialAccountId);
    }
  }, [initialAccountId, accounts.length]);

  async function authenticateAccount(accountId: string) {
    setIssuing(accountId);
    setProbeResult(null);
    setAuditLogs([]);
    try {
      const res = await fetch('/api/identity/issue-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId }),
      });
      const data = (await res.json()) as IdentitySessionResponse & { message?: string };
      if (!res.ok) throw new Error(data.message || 'Authentication failed.');
      setSession(data);
      await applyServerScope(data.token);
      if (data.identity.role === 'admin') {
        await Promise.all([loadAuditLogs(data.token), loadRbacMatrix()]);
      }
      onToast(
        isRtl
          ? `تم التحقق من الهوية وتفعيل مساحة: ${data.identity.roleLabelAr}`
          : `Identity verified — automatically activated ${data.identity.roleLabelEn}.`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to issue session.', 'error');
    } finally {
      setIssuing(null);
    }
  }

  async function applyServerScope(token: string) {
    const res = await fetch('/api/identity/filter-cases', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        cases: cases.map((c) => ({
          id: c.id,
          caseRef: c.caseRef,
          providerId: c.providerId || '',
          status: c.status,
          urgency: c.urgency,
          category: c.category,
          area: c.area,
          isOwnReport: currentUserUid ? c.reporterUid === currentUserUid : true,
        })),
      }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as {
      allowedIds: string[];
      deniedCount: number;
      scopeRule: string;
    };
    setAllowedIds(data.allowedIds);
    setDeniedCount(data.deniedCount);
    setScopeRule(data.scopeRule);
  }

  useEffect(() => {
    if (session?.token) {
      void applyServerScope(session.token);
    }
  }, [cases, session?.token]);

  async function loadAuditLogs(token: string) {
    const res = await fetch('/api/identity/audit-logs', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { logs?: SecurityAuditEntry[] };
      setAuditLogs(data.logs || []);
    }
  }

  async function loadRbacMatrix() {
    const res = await fetch('/api/identity/rbac-matrix');
    if (res.ok) {
      const data = (await res.json()) as { roles?: RbacMatrixRow[] };
      setRbacMatrix(data.roles || []);
    }
  }

  async function runAccessProbe(
    target: 'other_provider_case' | 'admin_audit_logs' | 'system_config' | 'all_cases_analytics',
  ) {
    if (!session) return;
    const res = await fetch('/api/identity/probe-access', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({ target }),
    });
    const data = (await res.json()) as { allowed: boolean; httpStatus: number; message: string };
    setProbeResult({
      status: data.httpStatus || res.status,
      allowed: Boolean(data.allowed),
      message: data.message,
    });
    if (session.identity.role === 'admin') {
      await loadAuditLogs(session.token);
    }
  }

  const authorizedCases = useMemo(() => {
    const idSet = new Set(allowedIds);
    return cases.filter((c) => idSet.has(c.id));
  }, [cases, allowedIds]);

  const categoryStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of authorizedCases) {
      map.set(c.category, (map.get(c.category) || 0) + 1);
    }
    return Array.from(map.entries()).map(([cat, count]) => ({
      name: CATEGORY_LABELS[cat as keyof typeof CATEGORY_LABELS]?.[lang] || cat,
      count,
    }));
  }, [authorizedCases, lang]);

  async function handleQuickPilgrimSubmit() {
    if (reportText.trim().length < 5) {
      onToast(isRtl ? 'يرجى كتابة نص البلاغ.' : 'Please enter complaint text.', 'error');
      return;
    }
    setSubmittingReport(true);
    try {
      const res = await fetch('/api/ai/analyze-complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: reportText,
          language: lang,
          providers: providers.map((p) => ({
            id: p.id,
            nameAr: p.nameAr,
            nameEn: p.nameEn,
            category: p.category,
            primaryArea: p.primaryArea,
          })),
          obligations: obligations.map((o) => ({
            id: o.id,
            code: o.code,
            category: o.category,
            titleAr: o.titleAr,
            titleEn: o.titleEn,
            clauseSummaryEn: o.clauseSummaryEn,
            slaHours: o.slaHours,
          })),
          existingCases: [],
        }),
      });
      const data = (await res.json()) as { analysis?: AiAnalysisResult; message?: string };
      if (!res.ok || !data.analysis) throw new Error(data.message || 'AI analysis failed.');
      const created = await createCaseFromAnalysis({
        description: reportText,
        sourceLanguage: /[\u0600-\u06FF]/.test(reportText) ? 'ar' : 'en',
        intakeChannel: 'simulated_nusuk',
        analysis: data.analysis,
        providers,
        obligations,
        attachSamplePhoto: true,
      });
      setReportText('');
      onToast(isRtl ? `تم إنشاء الحالة ${created.caseRef}.` : `Case ${created.caseRef} created.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to submit report.', 'error');
    } finally {
      setSubmittingReport(false);
    }
  }

  async function handleScopedRespond(c: OperationalCase) {
    if (respText.trim().length < 10) {
      onToast(isRtl ? 'اكتب تفاصيل المعالجة (10 أحرف على الأقل).' : 'Enter at least 10 characters.', 'error');
      return;
    }
    setRespBusy(true);
    try {
      await submitProviderResponse({
        caseItem: c,
        responseText: respText,
        providerLabel:
          (isRtl ? session?.identity.displayNameAr : session?.identity.displayNameEn) || 'Identity User',
        evidenceCaption: 'Verified via Identity-Auto Workspace',
        attachSamplePhoto: true,
      });
      setRespText('');
      setRespCaseId(null);
      onToast(isRtl ? 'تم حفظ الاستجابة في سجل الحالة.' : 'Response recorded.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to respond.', 'error');
    } finally {
      setRespBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E0DAD0]">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">
            {isRtl
              ? 'النموذج الثاني · التفعيل التلقائي بناءً على هوية المستخدم'
              : 'Model 2 · Automatic Identity-Based SURA Activation'}
          </p>
          <h1 className="text-2xl font-semibold text-[#0B1F3A] tracking-tight">
            {isRtl ? 'توجيه آلي بالصلاحيات والتحقق الخادمي' : 'Zero-Selector Identity Verification & RBAC'}
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            {isRtl
              ? 'حسابات مصادقة تجريبية لتوضيح إصدار رمز هوية موقّع (HMAC-SHA256) وتفعيل الواجهة المصرح بها تلقائياً.'
              : 'Simulated host test accounts issuing server-signed Bearer tokens (held in memory only) to auto-activate authorized workspaces.'}
          </p>
        </div>

        {session && (
          <button
            type="button"
            onClick={() => {
              setSession(null);
              setProbeResult(null);
              setAllowedIds([]);
              setAuditLogs([]);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-[#D8D1C5] bg-white text-[#0B1F3A] hover:bg-[#F2EFE8] whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            {isRtl ? 'تسجيل الخروج وتبديل الهوية' : 'Sign Out Host Identity'}
          </button>
        )}
      </div>

      {/* Unauthenticated: Test Account Sign-In Cards (NO manual role dropdown inside SURA!) */}
      {!session && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E0DAD0] rounded-lg p-5 text-xs text-[#475569] leading-relaxed flex items-start gap-3">
            <KeyRound className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
            <p>
              {isRtl
                ? 'في هذا النموذج لا يختار المستخدم دوره يدوياً داخل سُرى. اختر أحد حسابات المحاكاة التالية لتمثيل تسجيل الدخول عبر التطبيق المضيف، ثم راقب تحقق الخادم من الرمز الموقّع وتفعيل الواجهة المطابقة تلقائياً.'
                : 'Users never manually pick a role inside SURA. Authenticate as one of the 5 simulated host accounts below to observe server-side token signing, permission verification, and automatic workspace activation.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {accounts.map((acc) => (
              <button
                key={acc.accountId}
                type="button"
                disabled={Boolean(issuing)}
                onClick={() => authenticateAccount(acc.accountId)}
                className="text-start bg-white border border-[#E0DAD0] hover:border-[#0F766E] rounded-lg p-5 space-y-3 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#64748B]">{acc.identityBadge}</span>
                  <span className="text-[#8C7A5B]">{acc.hostSource}</span>
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#0B1F3A]">
                    {isRtl ? acc.roleLabelAr : acc.roleLabelEn}
                  </h2>
                  <p className="text-xs text-[#334155] mt-0.5">
                    {isRtl ? acc.displayNameAr : acc.displayNameEn}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {isRtl ? acc.departmentAr : acc.departmentEn}
                  </p>
                </div>
                <p className="text-xs font-medium text-[#0F766E] pt-1">
                  {issuing === acc.accountId
                    ? isRtl ? 'جاري التحقق وإصدار الرمز...' : 'Verifying identity token...'
                    : isRtl ? 'المصادقة وتفعيل سُرى تلقائياً ←' : 'Authenticate & Auto-Activate →'}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Authenticated: Activation Trace + Scoped Role Workspace */}
      {session && (
        <div className="space-y-6">
          {/* 4-Step Activation Trace Bar */}
          <section className="bg-[#0B1F3A] text-white rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-[#0F766E] flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-xs text-[#99F6E4]">
                    {isRtl ? 'هوية موثقة · تفعيل تلقائي' : 'Verified Identity · Auto-Activated'}
                  </p>
                  <p className="text-sm font-semibold">
                    {isRtl ? session.identity.roleLabelAr : session.identity.roleLabelEn} —{' '}
                    {isRtl ? session.identity.displayNameAr : session.identity.displayNameEn}
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                {session.identity.identityBadge} · {session.identity.permissions.length} perms
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-white/15 text-xs">
              {session.activationTrace.map((st, idx) => (
                <div key={st.step} className="space-y-0.5">
                  <p className="text-[#5EEAD4] font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>0{idx + 1}. {st.step.replace(/_/g, ' ')}</span>
                  </p>
                  <p className="text-[#CBD5E1] truncate">{st.detail}</p>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-[#E2E8F0]">
              {scopeRule}{' '}
              {deniedCount > 0
                ? isRtl
                  ? `(تم حجب ${deniedCount} سجلات غير مصرح بها على الخادم)`
                  : `(${deniedCount} unauthorized records filtered server-side)`
                : ''}
            </p>
          </section>

          {/* Live Server-Side Authorization Probe Strip */}
          <section className="bg-white border border-[#E0DAD0] rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#0B1F3A]">
                <Lock className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>{isRtl ? 'اختبار فرض الصلاحيات على الخادم (RBAC Probe)' : 'Live Server-Side RBAC Enforcement Test'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => runAccessProbe('other_provider_case')}
                  className="px-2.5 py-1.5 rounded border border-[#D8D1C5] bg-[#FCFBF9] hover:bg-[#F2EFE8] text-[#0B1F3A]"
                >
                  {isRtl ? 'طلب بيانات مزود آخر' : 'Request Other Provider'}
                </button>
                <button
                  type="button"
                  onClick={() => runAccessProbe('all_cases_analytics')}
                  className="px-2.5 py-1.5 rounded border border-[#D8D1C5] bg-[#FCFBF9] hover:bg-[#F2EFE8] text-[#0B1F3A]"
                >
                  {isRtl ? 'طلب تحليلات الإشراف' : 'Request Oversight Analytics'}
                </button>
                <button
                  type="button"
                  onClick={() => runAccessProbe('admin_audit_logs')}
                  className="px-2.5 py-1.5 rounded border border-[#D8D1C5] bg-[#FCFBF9] hover:bg-[#F2EFE8] text-[#0B1F3A]"
                >
                  {isRtl ? 'طلب سجل التدقيق الأمني' : 'Request Admin Audit Logs'}
                </button>
              </div>
            </div>
            {probeResult && (
              <div
                className={`px-3.5 py-2.5 rounded-md text-xs border flex items-center gap-2 ${
                  probeResult.allowed
                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                }`}
              >
                {probeResult.allowed ? (
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                )}
                <span className="font-mono font-semibold">{probeResult.status}</span>
                <span>{probeResult.message}</span>
              </div>
            )}
          </section>

          {/* ROLE 1: PILGRIM */}
          {session.identity.role === 'pilgrim' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#E0DAD0] rounded-lg p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[#0B1F3A]">
                    {isRtl ? 'بوابة ضيف الرحمن (مفعّلة تلقائياً)' : 'Pilgrim Reporting Workspace (Auto-Activated)'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setReportText(SAMPLE_HOTEL_COMPLAINT_AR)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {isRtl ? 'مثال عربي' : 'Arabic Sample'}
                  </button>
                </div>
                <textarea
                  rows={4}
                  dir="auto"
                  value={reportText}
                  onChange={(e) => setReportText(e.target.value)}
                  placeholder={isRtl ? 'اكتب بلاغك هنا...' : 'Submit your complaint...'}
                  className="w-full p-3.5 text-sm border border-[#D8D1C5] rounded-md bg-[#FCFBF9]"
                />
                <button
                  type="button"
                  disabled={submittingReport || reportText.trim().length < 5}
                  onClick={handleQuickPilgrimSubmit}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md bg-[#0F766E] text-white hover:bg-[#115E59] disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {submittingReport ? (isRtl ? 'جاري التحليل...' : 'Submitting...') : (isRtl ? 'إرسال البلاغ' : 'Submit Report')}
                </button>
              </div>
              <div className="lg:col-span-5 bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-3">
                <h3 className="text-sm font-semibold text-[#0B1F3A]">
                  {isRtl ? 'بلاغاتك فقط (عزل تلقائي)' : 'Your Reports Only (Scoped)'}
                </h3>
                <div className="divide-y divide-[#EFECE4] max-h-64 overflow-y-auto">
                  {authorizedCases.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onOpenCase(c)}
                      className="w-full text-start py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-[#FAF8F4]"
                    >
                      <span className="font-mono text-[#0B1F3A]">{c.caseRef}</span>
                      <span className="text-[#0F766E]">{STATUS_LABELS[c.status][lang]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* ROLE 2: SERVICE OPERATOR */}
          {session.identity.role === 'operator' && (
            <section className="bg-white border border-[#E0DAD0] rounded-lg p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#0B1F3A]">
                {isRtl ? 'لوحة التشغيل الميداني (الحالات النشطة فقط)' : 'Service Operator Queue (Active Triage Only)'}
              </h2>
              <div className="divide-y divide-[#EFECE4]">
                {authorizedCases.length === 0 ? (
                  <p className="py-6 text-xs text-[#64748B] text-center">
                    {isRtl ? 'لا توجد حالات نشطة.' : 'No active cases to triage.'}
                  </p>
                ) : (
                  authorizedCases.map((c) => {
                    const sla = formatTimeRemaining(c.slaDeadlineMs, lang);
                    return (
                      <div key={c.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono font-medium text-[#0B1F3A]">{c.caseRef}</span>
                            <span>·</span>
                            <span>{CATEGORY_LABELS[c.category][lang]}</span>
                            <span>·</span>
                            <span className={sla.isOverdue ? 'text-[#B91C1C] font-medium' : 'text-[#0F766E]'}>
                              {sla.label}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-[#0B1F3A]" dir="auto">
                            {isRtl ? c.titleAr : c.titleEn}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenCase(c)}
                          className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#D8D1C5] bg-white hover:bg-[#F2EFE8] whitespace-nowrap"
                        >
                          {isRtl ? 'مراجعة ومعالجة' : 'Triage Case'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* ROLE 3: SERVICE PROVIDER REPRESENTATIVE (STRICTLY SCOPED TO AL-SAFWA) */}
          {session.identity.role === 'provider_rep' && (
            <section className="space-y-4">
              <div className="p-4 rounded-md bg-[#F0FDFA] border border-[#99F6E4] flex items-center gap-3 text-xs text-[#115E59]">
                <Building2 className="w-4 h-4 shrink-0" />
                <span>
                  {isRtl
                    ? `نطاق البيانات معزول تلقائياً لمزود الخدمة: ${session.identity.scopedProviderNameAr}. لا يمكن الوصول لحالات أي مزود آخر.`
                    : `Strictly scoped to ${session.identity.scopedProviderNameEn}. Other providers' cases (${deniedCount}) are blocked by the server.`}
                </span>
              </div>

              <div className="bg-white border border-[#E0DAD0] rounded-lg divide-y divide-[#EFECE4]">
                {authorizedCases.length === 0 ? (
                  <p className="p-6 text-xs text-[#64748B] text-center">
                    {isRtl ? 'لا توجد حالات مسندة لمجموعة الصفوة حالياً.' : 'No cases assigned to this provider yet. Try submitting the Arabic Hotel Demo as Pilgrim!'}
                  </p>
                ) : (
                  authorizedCases.map((c) => (
                    <div key={c.id} className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-mono text-[#64748B]">{c.caseRef} · {STATUS_LABELS[c.status][lang]}</p>
                          <h3 className="text-sm font-semibold text-[#0B1F3A]" dir="auto">
                            {isRtl ? c.titleAr : c.titleEn}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRespCaseId(respCaseId === c.id ? null : c.id)}
                          className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#0F766E] text-white hover:bg-[#115E59]"
                        >
                          {isRtl ? 'تقديم رد وإثبات' : 'Respond & Upload Proof'}
                        </button>
                      </div>
                      {respCaseId === c.id && (
                        <div className="pt-3 border-t border-[#EFECE4] space-y-3">
                          <textarea
                            rows={2}
                            value={respText}
                            onChange={(e) => setRespText(e.target.value)}
                            placeholder={isRtl ? 'اكتب الإجراء التصحيحي المتخذ...' : 'Enter corrective response...'}
                            className="w-full p-2.5 text-xs border border-[#D8D1C5] rounded-md bg-[#FCFBF9]"
                          />
                          <div className="flex items-center gap-3">
                            <img src={SAMPLE_HOTEL_EVIDENCE_IMAGE} alt="Sample proof" referrerPolicy="no-referrer" className="w-14 h-10 rounded object-cover" />
                            <button
                              type="button"
                              disabled={respBusy}
                              onClick={() => handleScopedRespond(c)}
                              className="px-4 py-1.5 text-xs font-medium rounded bg-[#0B1F3A] text-white hover:bg-[#132B4C]"
                            >
                              {respBusy ? '...' : isRtl ? 'إرسال للتحقق' : 'Submit for Verification'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* ROLE 4: SUPERVISOR / OPERATIONS MANAGER */}
          {session.identity.role === 'supervisor' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-4">
                <h2 className="text-sm font-semibold text-[#0B1F3A]">
                  {isRtl ? 'تحليلات المشرف — توزيع الحالات' : 'Supervisor Analytics — Cases by Category'}
                </h2>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryStats} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-6 bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#0B1F3A]">
                  {isRtl ? 'الإشراف على الحالات والتصعيد' : 'Oversight & Verification Queue'}
                </h2>
                <div className="divide-y divide-[#EFECE4] max-h-56 overflow-y-auto">
                  {authorizedCases.map((c) => (
                    <div key={c.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <button type="button" onClick={() => onOpenCase(c)} className="text-start min-w-0">
                        <span className="font-mono font-medium text-[#0B1F3A]">{c.caseRef}</span>
                        <p className="text-[#475569] truncate" dir="auto">{isRtl ? c.titleAr : c.titleEn}</p>
                      </button>
                      {c.status !== 'resolved' ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await verifyAndResolveCase({
                              caseItem: c,
                              resolutionNote: 'Verified and closed by Supervisor workspace.',
                            });
                            onToast(isRtl ? 'تم التحقق وإغلاق الحالة.' : 'Case verified & resolved.');
                          }}
                          className="px-2.5 py-1 rounded bg-[#166534] text-white shrink-0"
                        >
                          {isRtl ? 'إغلاق' : 'Resolve'}
                        </button>
                      ) : (
                        <span className="text-[#166534] shrink-0">{STATUS_LABELS.resolved[lang]}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ROLE 5: AUTHORIZED ADMINISTRATOR */}
          {session.identity.role === 'admin' && (
            <div className="space-y-6">
              {/* RBAC Matrix */}
              <div className="bg-white border border-[#E0DAD0] rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E5E0D6]">
                  <h2 className="text-sm font-semibold text-[#0B1F3A]">
                    {isRtl ? 'مصفوفة الصلاحيات والتحكم بالوصول (RBAC)' : 'Authoritative RBAC Permission Matrix'}
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#FAF8F4] text-[#475569] border-b border-[#E5E0D6]">
                      <tr>
                        <th className="text-start px-5 py-3 font-medium">{isRtl ? 'الدور' : 'Role'}</th>
                        <th className="text-start px-4 py-3 font-medium">{isRtl ? 'نطاق البيانات' : 'Data Scope'}</th>
                        <th className="text-start px-5 py-3 font-medium">{isRtl ? 'الصلاحيات المعتمدة' : 'Permissions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4]">
                      {rbacMatrix.map((row) => (
                        <tr key={row.role}>
                          <td className="px-5 py-3 font-semibold text-[#0B1F3A]">
                            {isRtl ? row.roleLabelAr : row.roleLabelEn}
                          </td>
                          <td className="px-4 py-3 text-[#475569] font-mono">{row.scope}</td>
                          <td className="px-5 py-3 text-[#0F766E] font-mono">
                            {row.permissions.join(' · ')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* System Config (Escalation Thresholds) + Integrations */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-[#0B1F3A]">
                    {isRtl ? 'تهيئة عتبات التصعيد (محاكاة)' : 'Escalation Configuration (Simulated)'}
                  </h2>
                  {policies.slice(0, 3).map((pol) => (
                    <div key={pol.id} className="flex items-center justify-between gap-3 py-2 border-b border-[#EFECE4] last:border-b-0 text-xs">
                      <span className="text-[#0B1F3A] font-medium">{isRtl ? pol.nameAr : pol.nameEn}</span>
                      <div className="flex items-center gap-2 font-mono">
                        <span className="text-[#64748B]">Warn</span>
                        <input
                          type="number"
                          value={pol.warnAtPercent}
                          onChange={(e) => onUpdatePolicy({ ...pol, warnAtPercent: Number(e.target.value) || 75 })}
                          className="w-16 h-7 px-2 border border-[#D8D1C5] rounded text-end"
                        />
                        <span className="text-[#64748B]">%</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-[#0B1F3A]">
                    {isRtl ? 'التكاملات المقترحة (غير متصلة رسمياً)' : 'Proposed Ecosystem Connectors'}
                  </h2>
                  {PROPOSED_INTEGRATIONS.map((intg) => (
                    <div key={intg.id} className="flex items-center justify-between gap-2 py-2 border-b border-[#EFECE4] last:border-b-0 text-xs">
                      <span className="font-medium text-[#0B1F3A]">{isRtl ? intg.nameAr : intg.nameEn}</span>
                      <span className="text-[#8C7A5B]">{isRtl ? intg.statusAr : intg.statusEn}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Security Audit Log */}
              <div className="bg-white border border-[#E0DAD0] rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E5E0D6] flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#0B1F3A]">
                    {isRtl ? 'سجل التدقيق الأمني الخادمي' : 'Live Server-Side Security Audit Log'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => session && void loadAuditLogs(session.token)}
                    className="inline-flex items-center gap-1.5 text-xs text-[#0F766E] hover:underline"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {isRtl ? 'تحديث' : 'Refresh'}
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#FAF8F4] text-[#475569] border-b border-[#E5E0D6]">
                      <tr>
                        <th className="text-start px-4 py-2.5 font-medium">{isRtl ? 'الوقت' : 'Time'}</th>
                        <th className="text-start px-4 py-2.5 font-medium">{isRtl ? 'الدور' : 'Role'}</th>
                        <th className="text-start px-4 py-2.5 font-medium">{isRtl ? 'العملية' : 'Action'}</th>
                        <th className="text-start px-4 py-2.5 font-medium">{isRtl ? 'النتيجة' : 'Outcome'}</th>
                        <th className="text-start px-4 py-2.5 font-medium">{isRtl ? 'التفاصيل' : 'Detail'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4]">
                      {auditLogs.map((entry) => (
                        <tr key={entry.id}>
                          <td className="px-4 py-2.5 font-mono text-[#64748B] whitespace-nowrap">
                            {new Date(entry.timestamp).toLocaleTimeString()}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[#0B1F3A]">{entry.actorRole}</td>
                          <td className="px-4 py-2.5 font-mono text-[#334155]">{entry.action}</td>
                          <td className={`px-4 py-2.5 font-medium ${entry.outcome === 'denied' ? 'text-[#B91C1C]' : 'text-[#166534]'}`}>
                            {entry.outcome === 'denied' ? (
                              <span className="inline-flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" /> denied
                              </span>
                            ) : (
                              'allowed'
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-[#475569]">{entry.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
