import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Image as ImageIcon,
  Layers,
  MapPin,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CHANNEL_LABELS,
  formatTimeRemaining,
  getText,
  STATUS_LABELS,
  STATUS_ORDER,
  URGENCY_LABELS,
} from '@/src/lib/i18n';
import {
  confirmGuestResolution,
  escalateCase,
  fetchCaseDetails,
  flagCaseOverdue,
  reassignCaseProvider,
  verifyAndResolveCase,
} from '@/src/lib/caseService';
import type {
  CaseEvent,
  CaseEvidence,
  Language,
  OperationalCase,
  ServiceObligation,
  ServiceProvider,
} from '@/src/types/sura';

interface CaseDrawerProps {
  caseItem: OperationalCase | null;
  lang: Language;
  providers: ServiceProvider[];
  obligations: ServiceObligation[];
  sessionPreviews: Record<string, string>;
  onClose: () => void;
  onJumpToProvider: (caseItem: OperationalCase) => void;
  onToast: (message: string, kind?: 'success' | 'error') => void;
}

export function CaseDrawer({
  caseItem,
  lang,
  providers,
  obligations,
  sessionPreviews,
  onClose,
  onJumpToProvider,
  onToast,
}: CaseDrawerProps) {
  const t = getText(lang);
  const isRtl = lang === 'ar';

  const [events, setEvents] = useState<CaseEvent[]>([]);
  const [evidence, setEvidence] = useState<CaseEvidence[]>([]);
  const [loading, setLoading] = useState(false);

  const [activeAction, setActiveAction] = useState<'none' | 'resolve' | 'escalate' | 'assign'>('none');
  const [resolutionNote, setResolutionNote] = useState('');
  const [escalationReason, setEscalationReason] = useState('');
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!caseItem) return;
    setActiveAction('none');
    setResolutionNote('');
    setEscalationReason('');
    setSelectedProviderId(caseItem.providerId || '');
    let cancelled = false;
    setLoading(true);
    fetchCaseDetails(caseItem.id)
      .then((res) => {
        if (!cancelled) {
          setEvents(res.events);
          setEvidence(res.evidence);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEvents([]);
          setEvidence([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [caseItem?.id, caseItem?.updatedAt]);

  if (!caseItem) return null;

  const matchedObligation = obligations.find((o) => o.id === caseItem.obligationId);
  const sla = formatTimeRemaining(caseItem.slaDeadlineMs, lang);
  const isResolved = caseItem.status === 'resolved';
  const currentStepIdx =
    caseItem.status === 'escalated'
      ? STATUS_ORDER.indexOf('assigned')
      : Math.max(0, STATUS_ORDER.indexOf(caseItem.status));

  async function handleResolve() {
    if (!caseItem || resolutionNote.trim().length < 5) {
      onToast(
        isRtl ? 'يرجى إدخال ملاحظة تحقق واضحة قبل الإغلاق.' : 'Please enter a verification note before resolving.',
        'error',
      );
      return;
    }
    setSubmitting(true);
    try {
      await verifyAndResolveCase({ caseItem, resolutionNote });
      setActiveAction('none');
      setResolutionNote('');
      onToast(isRtl ? 'تم التحقق وإغلاق الحالة بنجاح.' : 'Case verified and resolved.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to resolve case.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEscalate() {
    if (!caseItem || escalationReason.trim().length < 5) {
      onToast(
        isRtl ? 'يرجى إدخال سبب التصعيد التشغيلي.' : 'Please provide an escalation reason.',
        'error',
      );
      return;
    }
    setSubmitting(true);
    try {
      await escalateCase({ caseItem, reason: escalationReason });
      setActiveAction('none');
      setEscalationReason('');
      onToast(isRtl ? 'تم تصعيد الحالة وتوثيق ذلك في السجل.' : 'Case escalated and logged in audit trail.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to escalate case.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssign() {
    if (!caseItem || !selectedProviderId) return;
    const provider = providers.find((p) => p.id === selectedProviderId);
    if (!provider) return;
    setSubmitting(true);
    try {
      await reassignCaseProvider({ caseItem, provider });
      setActiveAction('none');
      onToast(isRtl ? 'تم تحديث مزود الخدمة المسند.' : 'Assigned provider updated.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to assign provider.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSimulateOverdue() {
    if (!caseItem) return;
    setSubmitting(true);
    try {
      await flagCaseOverdue(caseItem);
      onToast(
        isRtl ? 'تمت محاكاة تجاوز مهلة SLA وإشعار المشغل.' : 'Simulated SLA breach flagged and logged.',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update SLA timer.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGuestConfirm(confirmed: boolean) {
    if (!caseItem) return;
    setSubmitting(true);
    try {
      await confirmGuestResolution(caseItem, confirmed);
      onToast(
        confirmed
          ? isRtl
            ? 'تم تأكيد وصول الحل وإغلاق البلاغ.'
            : 'Guest resolution confirmed and case closed.'
          : isRtl
            ? 'تم تصعيد البلاغ للمشرف لعدم وصول الحل.'
            : 'Resolution rejected; case escalated to supervisor.',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to record guest confirmation.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#071426]/45 backdrop-blur-[2px]">
      <div className="w-full max-w-2xl bg-[#FCFBF9] h-full overflow-y-auto border-s border-[#DDD6CA] flex flex-col">
        {/* Drawer Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-[#E5E0D6] px-6 py-4 flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
              <span className="font-mono font-medium text-[#0B1F3A] tabular-nums">{caseItem.caseRef}</span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[caseItem.category][lang]}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  caseItem.urgency === 'critical' || caseItem.urgency === 'high'
                    ? 'font-medium text-[#B91C1C]'
                    : 'text-[#475569]'
                }
              >
                {URGENCY_LABELS[caseItem.urgency][lang]}
              </span>
              {caseItem.isSimulated && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#8C7A5B]">{isRtl ? 'سجل محاكاة' : 'Simulated record'}</span>
                </>
              )}
            </div>
            <h2 className="text-lg font-semibold text-[#0B1F3A] leading-snug" dir="auto">
              {isRtl ? caseItem.titleAr : caseItem.titleEn}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close case details"
            className="p-2 rounded-md text-[#64748B] hover:text-[#0B1F3A] hover:bg-[#F2EFE8] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="p-6 space-y-6 flex-1">
          {/* Status + SLA strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E5E0D6]">
            <div className="space-y-1">
              <p className="text-xs text-[#64748B]">{isRtl ? 'الحالة الحالية' : 'Current status'}</p>
              <div className="flex items-center gap-2 text-sm font-semibold">
                {caseItem.status === 'resolved' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#166534]" />
                ) : caseItem.status === 'escalated' ? (
                  <ShieldAlert className="w-4 h-4 text-[#B91C1C]" />
                ) : (
                  <Clock className="w-4 h-4 text-[#0F766E]" />
                )}
                <span
                  className={
                    caseItem.status === 'resolved'
                      ? 'text-[#166534]'
                      : caseItem.status === 'escalated'
                        ? 'text-[#B91C1C]'
                        : 'text-[#0B1F3A]'
                  }
                >
                  {STATUS_LABELS[caseItem.status][lang]}
                </span>
                {caseItem.escalationLevel > 0 && (
                  <span className="text-xs font-mono text-[#B91C1C] tabular-nums">
                    L{caseItem.escalationLevel}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-[#64748B]">{isRtl ? 'مهلة SLA المستهدفة' : 'Configured SLA target'}</p>
              <p
                className={`text-sm font-mono font-medium tabular-nums ${
                  isResolved
                    ? 'text-[#166534]'
                    : sla.isOverdue
                      ? 'text-[#B91C1C]'
                      : sla.isWarning
                        ? 'text-[#B45309]'
                        : 'text-[#0B1F3A]'
                }`}
              >
                {isResolved
                  ? isRtl
                    ? `مغلق (${caseItem.slaHours}س)`
                    : `Closed (${caseItem.slaHours}h SLA)`
                  : `${sla.label} · ${caseItem.slaHours}h`}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-[#64748B]">{isRtl ? 'قناة الاستقبال' : 'Intake channel'}</p>
              <p className="text-sm font-medium text-[#0B1F3A]">
                {CHANNEL_LABELS[caseItem.intakeChannel][lang]}
              </p>
            </div>
          </div>

          {/* Lifecycle Progress Bar */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-[#475569]">{t.lifecycleTitle}</h3>
            <div className="grid grid-cols-7 gap-1.5">
              {STATUS_ORDER.map((step, idx) => {
                const done = idx <= currentStepIdx || isResolved;
                return (
                  <div key={step} className="space-y-1.5">
                    <div
                      className={`h-1.5 rounded-sm ${
                        caseItem.status === 'escalated' && step === 'assigned'
                          ? 'bg-[#B91C1C]'
                          : done
                            ? isResolved
                              ? 'bg-[#166534]'
                              : 'bg-[#0F766E]'
                            : 'bg-[#E5E0D6]'
                      }`}
                    />
                    <p
                      className={`text-[11px] leading-tight truncate ${
                        done ? 'text-[#0B1F3A] font-medium' : 'text-[#94A3B8]'
                      }`}
                      title={STATUS_LABELS[step][lang]}
                    >
                      {STATUS_LABELS[step][lang]}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Original Complaint */}
          <section className="bg-white border border-[#E5E0D6] rounded-md p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
              <span className="font-semibold text-[#0B1F3A]">{t.descriptionLabel}</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {caseItem.area}
                {caseItem.locationDetail ? ` · ${caseItem.locationDetail}` : ''}
              </span>
            </div>
            <p className="text-sm text-[#1E293B] leading-relaxed whitespace-pre-wrap" dir="auto">
              {caseItem.description}
            </p>
          </section>

          {/* AI Advisory Summary + Obligation & Provider Reference */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E5E0D6] rounded-md p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
                <Layers className="w-3.5 h-3.5" />
                <span>{t.aiPreviewTitle}</span>
              </div>
              <p className="text-xs text-[#334155] leading-relaxed" dir="auto">
                {isRtl ? caseItem.aiSummaryAr || caseItem.titleAr : caseItem.aiSummaryEn || caseItem.titleEn}
              </p>
              {caseItem.priorityRationale && (
                <p className="text-xs text-[#64748B] leading-relaxed pt-2 border-t border-[#F1EDE5]">
                  {caseItem.priorityRationale}
                </p>
              )}
              <p className="text-[11px] text-[#8C7A5B] pt-1">{t.aiAdvisoryTag}</p>
            </div>

            <div className="bg-white border border-[#E5E0D6] rounded-md p-4 space-y-2">
              <p className="text-xs font-semibold text-[#0B1F3A]">
                {isRtl ? 'المسؤولية والالتزام النموذجي' : 'Assigned Entity & Sample Obligation'}
              </p>
              <p className="text-sm font-medium text-[#0B1F3A]">
                {(isRtl ? caseItem.providerNameAr : caseItem.providerNameEn) ||
                  (isRtl ? 'غير مسند بعد' : 'Unassigned')}
              </p>
              {matchedObligation ? (
                <div className="text-xs text-[#475569] space-y-1 pt-2 border-t border-[#F1EDE5]">
                  <p className="font-mono text-[#0F766E]">{matchedObligation.code} · {matchedObligation.slaHours}h</p>
                  <p className="leading-relaxed">
                    {isRtl ? matchedObligation.clauseSummaryAr : matchedObligation.clauseSummaryEn}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[#64748B] pt-2 border-t border-[#F1EDE5]">
                  {isRtl
                    ? 'لم يرتبط نموذج التزام محدد بهذه الحالة.'
                    : 'No sample obligation clause linked to this case.'}
                </p>
              )}
            </div>
          </section>

          {/* Escalation Notice if applicable */}
          {caseItem.escalationReason && (
            <section className="p-4 rounded-md border border-[#FECACA] bg-[#FEF2F2] space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#991B1B]">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  {isRtl
                    ? `تصعيد تشغيلي (المستوى ${caseItem.escalationLevel})`
                    : `Operational Escalation (Level ${caseItem.escalationLevel})`}
                </span>
              </div>
              <p className="text-xs text-[#7F1D1D] leading-relaxed">{caseItem.escalationReason}</p>
            </section>
          )}

          {/* Provider Response */}
          <section className="bg-white border border-[#E5E0D6] rounded-md p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#0B1F3A]">{t.providerRespTitle}</h3>
              {!isResolved && (
                <button
                  type="button"
                  onClick={() => onJumpToProvider(caseItem)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
                >
                  <span>{t.openInProviderBtn}</span>
                  <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
              )}
            </div>
            {caseItem.providerResponseText ? (
              <p className="text-sm text-[#1E293B] leading-relaxed whitespace-pre-wrap" dir="auto">
                {caseItem.providerResponseText}
              </p>
            ) : (
              <p className="text-xs text-[#64748B]">{t.noProviderRespYet}</p>
            )}
          </section>

          {/* Guest Resolution Confirmation Bar */}
          {(caseItem.status === 'verification' || caseItem.status === 'provider_response') && (
            <section className="bg-[#FCFBF9] border border-[#D8D1C5] rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#0B1F3A]">
                  {isRtl ? 'تأكيد استلام الحل من ضيف الرحمن' : 'Guest Resolution Confirmation'}
                </p>
                <p className="text-xs text-[#64748B]">
                  {isRtl
                    ? 'هل تم حل البلاغ فعلياً؟ تأكيد الضيف يغلق الحالة أو يصعّدها تلقائياً.'
                    : 'Confirm whether the issue was resolved to close the case or escalate it.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleGuestConfirm(true)}
                  className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#166534] text-white hover:bg-[#14532D] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {isRtl ? 'نعم، تأكيد الإغلاق' : 'Confirm Resolved'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleGuestConfirm(false)}
                  className="px-3.5 py-2 text-xs font-medium rounded-md border border-[#FCA5A5] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {isRtl ? 'لا، تصعيد للمشرف' : 'Not Resolved — Escalate'}
                </button>
              </div>
            </section>
          )}

          {/* Resolution Summary if resolved */}
          {isResolved && caseItem.resolutionSummary && (
            <section className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-md p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
                <CheckCircle2 className="w-4 h-4" />
                <span>{t.terminalResolvedNotice}</span>
              </div>
              <p className="text-sm text-[#14532D] leading-relaxed" dir="auto">
                {caseItem.resolutionSummary}
              </p>
            </section>
          )}

          {/* Evidence & Attachments */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-[#475569]">{t.evidenceTitle}</h3>
            {evidence.length === 0 ? (
              <p className="text-xs text-[#64748B]">{t.noEvidenceYet}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {evidence.map((ev) => {
                  const previewUrl = ev.sampleAssetPath || sessionPreviews[ev.fileName];
                  return (
                    <div
                      key={ev.id}
                      className="bg-white border border-[#E5E0D6] rounded-md overflow-hidden"
                    >
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={ev.caption || ev.fileName}
                          referrerPolicy="no-referrer"
                          className="w-full h-36 object-cover bg-[#EDE9E0]"
                        />
                      ) : (
                        <div className="w-full h-24 bg-[#F2EFE8] flex items-center justify-center text-[#64748B]">
                          {ev.mimeType.startsWith('image/') ? (
                            <ImageIcon className="w-6 h-6" />
                          ) : (
                            <FileText className="w-6 h-6" />
                          )}
                        </div>
                      )}
                      <div className="p-3 space-y-1 text-xs">
                        <p className="font-medium text-[#0B1F3A] truncate" title={ev.fileName}>
                          {ev.fileName}
                        </p>
                        {ev.caption && (
                          <p className="text-[#475569] leading-snug">{ev.caption}</p>
                        )}
                        <p className="text-[11px] font-mono text-[#64748B] tabular-nums">
                          {ev.uploadedByRole} · {(ev.sizeBytes / 1024).toFixed(1)} KB
                          {ev.sha256Short ? ` · ${ev.sha256Short.slice(0, 8)}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Operator Actions */}
          {!isResolved && (
            <section className="pt-4 border-t border-[#E5E0D6] space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveAction(activeAction === 'resolve' ? 'none' : 'resolve')}
                  className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#0F766E] text-white hover:bg-[#115E59] transition-colors whitespace-nowrap"
                >
                  {t.verifyResolveBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAction(activeAction === 'assign' ? 'none' : 'assign')}
                  className="px-3.5 py-2 text-xs font-medium rounded-md border border-[#D8D1C5] bg-white text-[#0B1F3A] hover:bg-[#F2EFE8] transition-colors whitespace-nowrap"
                >
                  {t.assignProviderBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAction(activeAction === 'escalate' ? 'none' : 'escalate')}
                  className="px-3.5 py-2 text-xs font-medium rounded-md border border-[#FCA5A5] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors whitespace-nowrap"
                >
                  {t.escalateBtn}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSimulateOverdue}
                  className="px-3.5 py-2 text-xs font-medium rounded-md border border-[#FCD34D] bg-white text-[#B45309] hover:bg-[#FFFBEB] transition-colors whitespace-nowrap"
                >
                  {t.flagSlaBtn}
                </button>
              </div>

              {activeAction === 'resolve' && (
                <div className="bg-white border border-[#E5E0D6] rounded-md p-4 space-y-3">
                  <label className="block text-xs font-medium text-[#0B1F3A]">
                    {t.resolutionNoteLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    placeholder={
                      isRtl
                        ? 'مثال: تم التحقق من تبريد الغرفة وإغلاق البلاغ بالتنسيق مع المستفيد...'
                        : 'Example: Confirmed room cooling restored and verified with the pilgrim...'
                    }
                    className="w-full px-3 py-2 text-sm border border-[#D8D1C5] rounded-md bg-[#FCFBF9] focus:outline-none focus:border-[#0F766E]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleResolve}
                      className="px-4 py-2 text-xs font-medium rounded-md bg-[#166534] text-white hover:bg-[#14532D] disabled:opacity-60"
                    >
                      {t.submitActionBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveAction('none')}
                      className="px-3 py-2 text-xs text-[#64748B] hover:text-[#0B1F3A]"
                    >
                      {t.cancelBtn}
                    </button>
                  </div>
                </div>
              )}

              {activeAction === 'escalate' && (
                <div className="bg-white border border-[#FECACA] rounded-md p-4 space-y-3">
                  <label className="block text-xs font-medium text-[#991B1B]">
                    {t.escalationReasonLabel}
                  </label>
                  <textarea
                    rows={2}
                    value={escalationReason}
                    onChange={(e) => setEscalationReason(e.target.value)}
                    placeholder={
                      isRtl
                        ? 'سبب التصعيد وفق سياسة التأخير الداخلية...'
                        : 'Reason for escalation per internal SLA threshold...'
                    }
                    className="w-full px-3 py-2 text-sm border border-[#FECACA] rounded-md bg-[#FCFBF9] focus:outline-none focus:border-[#B91C1C]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleEscalate}
                      className="px-4 py-2 text-xs font-medium rounded-md bg-[#B91C1C] text-white hover:bg-[#991B1B] disabled:opacity-60"
                    >
                      {t.submitActionBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveAction('none')}
                      className="px-3 py-2 text-xs text-[#64748B] hover:text-[#0B1F3A]"
                    >
                      {t.cancelBtn}
                    </button>
                  </div>
                </div>
              )}

              {activeAction === 'assign' && (
                <div className="bg-white border border-[#E5E0D6] rounded-md p-4 space-y-3">
                  <label className="block text-xs font-medium text-[#0B1F3A]">
                    {t.assignProviderBtn}
                  </label>
                  <select
                    value={selectedProviderId}
                    onChange={(e) => setSelectedProviderId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D8D1C5] rounded-md bg-[#FCFBF9]"
                  >
                    <option value="">{isRtl ? 'اختر مزود خدمة...' : 'Select provider...'}</option>
                    {providers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {isRtl ? p.nameAr : p.nameEn} · {p.primaryArea}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={submitting || !selectedProviderId}
                      onClick={handleAssign}
                      className="px-4 py-2 text-xs font-medium rounded-md bg-[#0B1F3A] text-white hover:bg-[#132B4C] disabled:opacity-60"
                    >
                      {t.submitActionBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveAction('none')}
                      className="px-3 py-2 text-xs text-[#64748B] hover:text-[#0B1F3A]"
                    >
                      {t.cancelBtn}
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Complete Activity & Audit History */}
          <section className="pt-4 border-t border-[#E5E0D6] space-y-3">
            <h3 className="text-xs font-semibold text-[#475569]">{t.historyTitle}</h3>
            {loading ? (
              <p className="text-xs text-[#64748B]">{isRtl ? 'جاري تحميل السجل...' : 'Loading audit trail...'}</p>
            ) : events.length === 0 ? (
              <p className="text-xs text-[#64748B]">{isRtl ? 'لا توجد أحداث مسجلة.' : 'No history events yet.'}</p>
            ) : (
              <ol className="space-y-3">
                {events.map((ev) => (
                  <li key={ev.id} className="pb-3 border-b border-[#EFECE4] last:border-b-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#0B1F3A]">{ev.actorLabel}</span>
                      <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        {new Date(ev.createdAt).toLocaleString(isRtl ? 'ar-SA' : 'en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-[#334155] leading-relaxed" dir="auto">
                      {isRtl ? ev.summaryAr : ev.summaryEn}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
