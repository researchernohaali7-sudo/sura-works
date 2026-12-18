import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, FileUp, Send } from 'lucide-react';
import {
  CATEGORY_LABELS,
  formatTimeRemaining,
  getText,
  STATUS_LABELS,
} from '@/src/lib/i18n';
import { AVATAR_PROVIDER_IMAGE, SAMPLE_HOTEL_EVIDENCE_IMAGE } from '@/src/lib/sampleData';
import { sha256Short, submitProviderResponse } from '@/src/lib/caseService';
import type {
  Language,
  OperationalCase,
  ServiceObligation,
  ServiceProvider,
} from '@/src/types/sura';

interface ProviderPortalProps {
  lang: Language;
  cases: OperationalCase[];
  providers: ServiceProvider[];
  obligations: ServiceObligation[];
  focusedCaseId: string | null;
  onOpenCase: (caseItem: OperationalCase) => void;
  onRegisterPreview: (fileName: string, url: string) => void;
  onToast: (message: string, kind?: 'success' | 'error') => void;
}

export function ProviderPortal({
  lang,
  cases,
  providers,
  obligations,
  focusedCaseId,
  onOpenCase,
  onRegisterPreview,
  onToast,
}: ProviderPortalProps) {
  const t = getText(lang);
  const isRtl = lang === 'ar';

  const [selectedProviderId, setSelectedProviderId] = useState<string>('all');
  const [activeCaseId, setActiveCaseId] = useState<string | null>(focusedCaseId);
  const [responseText, setResponseText] = useState('');
  const [evidenceCaption, setEvidenceCaption] = useState('');
  const [attachSamplePhoto, setAttachSamplePhoto] = useState(true);
  const [uploadedFile, setUploadedFile] = useState<{ file: File; checksum: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (focusedCaseId) {
      setActiveCaseId(focusedCaseId);
      const found = cases.find((c) => c.id === focusedCaseId);
      if (found?.providerId) {
        setSelectedProviderId(found.providerId);
      }
    }
  }, [focusedCaseId, cases]);

  const queue = useMemo(() => {
    const filtered =
      selectedProviderId === 'all'
        ? cases
        : cases.filter((c) => c.providerId === selectedProviderId);
    return filtered.sort((a, b) => a.slaDeadlineMs - b.slaDeadlineMs);
  }, [cases, selectedProviderId]);

  const activeCase = queue.find((c) => c.id === activeCaseId) || queue.find((c) => c.status !== 'resolved') || queue[0] || null;
  const matchedObligation = activeCase
    ? obligations.find((o) => o.id === activeCase.obligationId)
    : undefined;

  const stats = useMemo(() => {
    const total = queue.length;
    const pending = queue.filter(
      (c) => c.status === 'assigned' || c.status === 'escalated' || c.status === 'classified',
    ).length;
    const onTime = queue.filter(
      (c) =>
        (c.status === 'resolved' && (c.resolvedAtMs ?? Date.now()) <= c.slaDeadlineMs) ||
        (c.status !== 'resolved' && c.slaDeadlineMs >= Date.now()),
    ).length;
    const onTimeRate = total > 0 ? Math.round((onTime / total) * 100) : 100;
    const responded = queue.filter((c) => c.providerRespondedAtMs);
    const avgMins =
      responded.length > 0
        ? Math.round(
            responded.reduce(
              (acc, c) => acc + Math.max(5, (c.providerRespondedAtMs! - new Date(c.createdAt).getTime()) / 60000),
              0,
            ) / responded.length,
          )
        : 0;
    return { total, pending, onTimeRate, avgMins };
  }, [queue]);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      onToast(isRtl ? 'حجم الملف يتجاوز 15MB.' : 'File exceeds 15 MB limit.', 'error');
      return;
    }
    const checksum = await sha256Short(file);
    setUploadedFile({ file, checksum });
    if (file.type.startsWith('image/')) {
      onRegisterPreview(file.name, URL.createObjectURL(file));
    }
  }

  async function handleSubmitResponse() {
    if (!activeCase) return;
    if (responseText.trim().length < 10) {
      onToast(
        isRtl
          ? 'يرجى كتابة تفاصيل الإجراء التصحيحي (10 أحرف على الأقل).'
          : 'Please describe the corrective action (at least 10 characters).',
        'error',
      );
      return;
    }
    setSubmitting(true);
    try {
      const providerLabel =
        (isRtl ? activeCase.providerNameAr : activeCase.providerNameEn) || 'Service Provider Desk';
      await submitProviderResponse({
        caseItem: activeCase,
        responseText,
        providerLabel,
        evidenceCaption:
          evidenceCaption ||
          (isRtl ? 'صورة فحص ومعالجة بعد التدخل الميداني (عينة)' : 'Post-intervention inspection photo (sample)'),
        attachSamplePhoto,
        uploadedFile,
      });
      setResponseText('');
      setEvidenceCaption('');
      setUploadedFile(null);
      onToast(
        isRtl
          ? 'تم إرسال الرد وإحالة الحالة لمشرف العمليات للتحقق.'
          : 'Response submitted and routed to Operations for verification.',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to submit response.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E0DAD0]">
        <div className="flex items-center gap-4">
          <img
            src={AVATAR_PROVIDER_IMAGE}
            alt="Hospitality service quality manager"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-md object-cover border border-[#E0DAD0] shrink-0"
          />
          <div>
            <h1 className="text-2xl font-semibold text-[#0B1F3A] tracking-tight">{t.providerTitle}</h1>
            <p className="text-sm text-[#475569]">{t.providerSubtitle}</p>
          </div>
        </div>

        <div className="space-y-1 min-w-[260px]">
          <label htmlFor="sura-provider-select" className="block text-[11px] font-medium text-[#64748B]">
            {t.selectProviderLabel}
          </label>
          <select
            id="sura-provider-select"
            value={selectedProviderId}
            onChange={(e) => setSelectedProviderId(e.target.value)}
            className="w-full h-10 px-3 text-xs border border-[#D8D1C5] rounded-md bg-white text-[#0B1F3A]"
          >
            <option value="all">{isRtl ? 'جميع المزودين (عرض العرض)' : 'All sample providers'}</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {isRtl ? p.nameAr : p.nameEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="bg-white border border-[#E0DAD0] rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#EFECE4]">
        <div className="p-5 space-y-1">
          <p className="text-xs text-[#64748B]">{t.providerAssignedCount}</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-[#0B1F3A]">{stats.total}</p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs text-[#64748B]">{t.providerPendingCount}</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-[#B45309]">{stats.pending}</p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs text-[#64748B]">{t.providerOnTimeRate}</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-[#0F766E]">{stats.onTimeRate}%</p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs text-[#64748B]">{t.providerAvgResp}</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-[#0B1F3A]">
            {stats.avgMins > 0 ? `${stats.avgMins}m` : '—'}
          </p>
        </div>
      </section>

      {/* Queue + Response Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E0DAD0] rounded-lg divide-y divide-[#EFECE4]">
          {queue.length === 0 ? (
            <p className="p-6 text-xs text-[#64748B] text-center">{t.providerQueueEmpty}</p>
          ) : (
            queue.map((c) => {
              const sla = formatTimeRemaining(c.slaDeadlineMs, lang);
              const isSelected = activeCase?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCaseId(c.id)}
                  className={`w-full text-start px-5 py-4 transition-colors space-y-1.5 ${
                    isSelected ? 'bg-[#F0FDFA]' : 'hover:bg-[#FAF8F4]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-medium text-[#0B1F3A] tabular-nums">{c.caseRef}</span>
                    <span
                      className={
                        c.status === 'resolved'
                          ? 'text-[#166534] font-medium'
                          : sla.isOverdue
                            ? 'text-[#B91C1C] font-medium'
                            : 'text-[#0F766E]'
                      }
                    >
                      {STATUS_LABELS[c.status][lang]}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#0B1F3A]" dir="auto">
                    {isRtl ? c.titleAr : c.titleEn}
                  </p>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span>{c.area}</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="w-3 h-3" />
                      {c.status === 'resolved' ? 'Closed' : sla.label}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E0DAD0] rounded-lg p-6 space-y-5">
          {!activeCase ? (
            <p className="text-sm text-[#64748B] py-8 text-center">{t.providerQueueEmpty}</p>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5E0D6]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-mono font-medium text-[#0B1F3A]">{activeCase.caseRef}</span>
                    <span aria-hidden="true">·</span>
                    <span>{CATEGORY_LABELS[activeCase.category][lang]}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-[#0B1F3A]" dir="auto">
                    {isRtl ? activeCase.titleAr : activeCase.titleEn}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCase(activeCase)}
                  className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap"
                >
                  {isRtl ? 'فتح الملف الكامل' : 'Open full record'}
                </button>
              </div>

              <div className="space-y-2 text-sm text-[#334155]">
                <p className="text-xs font-semibold text-[#64748B]">{t.descriptionLabel}</p>
                <p className="leading-relaxed bg-[#FAF8F4] border border-[#EFECE4] rounded-md p-3.5" dir="auto">
                  {activeCase.description}
                </p>
              </div>

              {matchedObligation && (
                <div className="p-3.5 rounded-md border border-[#E5E0D6] bg-[#FCFBF9] space-y-1 text-xs">
                  <p className="font-mono font-medium text-[#0F766E]">
                    {matchedObligation.code} · {matchedObligation.slaHours}h SLA
                  </p>
                  <p className="text-[#475569] leading-relaxed">
                    {isRtl ? matchedObligation.clauseSummaryAr : matchedObligation.clauseSummaryEn}
                  </p>
                </div>
              )}

              {activeCase.status === 'resolved' ? (
                <div className="p-4 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534] space-y-1">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.terminalResolvedNotice}</span>
                  </div>
                  {activeCase.resolutionSummary && <p>{activeCase.resolutionSummary}</p>}
                </div>
              ) : (
                <div className="space-y-4 pt-2 border-t border-[#E5E0D6]">
                  <h3 className="text-sm font-semibold text-[#0B1F3A]">{t.respondTitle}</h3>

                  <textarea
                    rows={4}
                    dir="auto"
                    value={responseText}
                    onChange={(e) => setResponseText(e.target.value)}
                    placeholder={t.responsePlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8D1C5] rounded-md bg-[#FCFBF9] focus:outline-none focus:border-[#0F766E]"
                  />

                  <input
                    type="text"
                    value={evidenceCaption}
                    onChange={(e) => setEvidenceCaption(e.target.value)}
                    placeholder={t.evidenceCaptionPlaceholder}
                    className="w-full h-10 px-3 text-xs border border-[#D8D1C5] rounded-md bg-[#FCFBF9]"
                  />

                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[#D8D1C5] bg-[#FCFBF9] text-[#0B1F3A] hover:bg-[#F2EFE8] cursor-pointer">
                      <FileUp className="w-3.5 h-3.5 text-[#0F766E]" />
                      <span>{uploadedFile ? uploadedFile.file.name : t.fileAttachLabel}</span>
                      <input type="file" onChange={handleFileSelect} className="hidden" accept="image/*,.pdf" />
                    </label>

                    <label className="inline-flex items-center gap-2 text-[#475569] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={attachSamplePhoto}
                        onChange={(e) => setAttachSamplePhoto(e.target.checked)}
                        className="rounded border-[#CBD5E1] text-[#0F766E]"
                      />
                      <span>{t.attachSampleEvidenceBtn}</span>
                    </label>
                  </div>

                  {attachSamplePhoto && (
                    <div className="flex items-center gap-3 p-2.5 rounded-md bg-[#F7F5F0] border border-[#E5E0D6]">
                      <img
                        src={SAMPLE_HOTEL_EVIDENCE_IMAGE}
                        alt="Sample inspection thermostat evidence"
                        referrerPolicy="no-referrer"
                        className="w-16 h-12 rounded object-cover shrink-0"
                      />
                      <p className="text-xs text-[#475569]">
                        {isRtl
                          ? 'سيتم إرفاق صورة الفحص التجريبية وتحديث حالة البلاغ إلى «قيد التحقق».'
                          : 'Sample inspection photo will be attached and case status updated to Under Verification.'}
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitResponse}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md bg-[#0F766E] text-white hover:bg-[#115E59] disabled:opacity-50 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? t.submittingResponseBtn : t.sendResponseBtn}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
