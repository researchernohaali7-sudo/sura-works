import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileUp,
  Layers,
  Mic,
  Search,
  Send,
  Square,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVoiceTools } from '@/src/hooks/useVoiceTools';
import {
  CATEGORY_LABELS,
  CHANNEL_LABELS,
  formatTimeRemaining,
  getText,
  STATUS_LABELS,
  URGENCY_LABELS,
} from '@/src/lib/i18n';
import {
  HERO_ARCHITECTURE_IMAGE,
  SAMPLE_HOTEL_COMPLAINT_AR,
  SAMPLE_HOTEL_EVIDENCE_IMAGE,
} from '@/src/lib/sampleData';
import { confirmGuestResolution, createCaseFromAnalysis, sha256Short } from '@/src/lib/caseService';
import {
  PACKAGE_CLAUSES_META,
  PILGRIM_LANG_PACKS,
  type PilgrimLangCode,
} from '@/src/lib/pilgrimLanguages';
import type {
  AiAnalysisResult,
  IntakeChannel,
  Language,
  OperationalCase,
  ServiceObligation,
  ServiceProvider,
} from '@/src/types/sura';

interface PilgrimPortalProps {
  lang: Language;
  preferredPilgrimLang?: PilgrimLangCode;
  cases: OperationalCase[];
  providers: ServiceProvider[];
  obligations: ServiceObligation[];
  onCaseCreated: (created: OperationalCase) => void;
  onOpenCase: (caseItem: OperationalCase) => void;
  onRegisterPreview: (fileName: string, url: string) => void;
  onToast: (message: string, kind?: 'success' | 'error') => void;
}

export function PilgrimPortal({
  lang,
  preferredPilgrimLang,
  cases,
  providers,
  obligations,
  onCaseCreated,
  onOpenCase,
  onRegisterPreview,
  onToast,
}: PilgrimPortalProps) {
  const t = getText(lang);
  const isRtl = lang === 'ar';

  const [pilgrimLang, setPilgrimLang] = useState<PilgrimLangCode>(
    preferredPilgrimLang || (lang === 'ar' ? 'ar' : 'en'),
  );
  useEffect(() => {
    if (preferredPilgrimLang) {
      setPilgrimLang(preferredPilgrimLang);
    }
  }, [preferredPilgrimLang]);
  const pack = PILGRIM_LANG_PACKS[pilgrimLang];
  const [confirmingCaseId, setConfirmingCaseId] = useState<string | null>(null);

  const [description, setDescription] = useState('');
  const [channel, setChannel] = useState<IntakeChannel>('web_text');
  const [locationHint, setLocationHint] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [attachSamplePhoto, setAttachSamplePhoto] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{ file: File; checksum: string } | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [analysis, setAnalysis] = useState<AiAnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [lastCreatedRef, setLastCreatedRef] = useState<string | null>(null);

  const handleTranscriptChunk = useCallback((chunk: string) => {
    setDescription((prev) => (prev.trim() ? `${prev.trim()} ${chunk}` : chunk));
    setChannel('voice');
    setAnalysis(null);
  }, []);

  const voice = useVoiceTools({
    speechLocale: pack.speechLocale,
    coreLang: lang,
    onTranscriptChunk: handleTranscriptChunk,
    onMessage: onToast,
  });

  // Case search
  const [refQuery, setRefQuery] = useState('');

  const filteredCases = useMemo(() => {
    const q = refQuery.trim().toLowerCase();
    if (!q) return cases;
    return cases.filter(
      (c) =>
        c.caseRef.toLowerCase().includes(q) ||
        c.titleAr.toLowerCase().includes(q) ||
        c.titleEn.toLowerCase().includes(q) ||
        c.area.toLowerCase().includes(q),
    );
  }, [cases, refQuery]);

  function handleLoadDemo() {
    setDescription(SAMPLE_HOTEL_COMPLAINT_AR);
    setLocationHint('Ajyad, Makkah · Room 412');
    setChannel('simulated_nusuk');
    setAttachSamplePhoto(true);
    setAnalysis(null);
    setAnalysisError(null);
    onToast(
      isRtl
        ? 'تم تحميل مثال البلاغ الفندقي العربي. اضغط على «تحليل بالذكاء الاصطناعي».'
        : 'Arabic hotel complaint loaded. Click "Analyze with AI" to process.',
    );
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      onToast(isRtl ? 'حجم الملف يتجاوز الحد المسموح (15MB).' : 'File exceeds 15 MB limit.', 'error');
      return;
    }
    const checksum = await sha256Short(file);
    setUploadedFile({ file, checksum });
    if (file.type.startsWith('image/')) {
      onRegisterPreview(file.name, URL.createObjectURL(file));
    }
  }

  async function handleAnalyze() {
    if (description.trim().length < 5) {
      setAnalysisError(
        isRtl ? 'يرجى كتابة وصف واضح للبلاغ (5 أحرف على الأقل).' : 'Please describe the issue (at least 5 characters).',
      );
      return;
    }
    setAnalyzing(true);
    setAnalysisError(null);
    setLastCreatedRef(null);
    try {
      const response = await fetch('/api/ai/analyze-complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `${description.trim()}${locationHint.trim() ? `\nLocation hint: ${locationHint.trim()}` : ''}`,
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
          existingCases: cases.slice(0, 25).map((c) => ({
            id: c.id,
            caseRef: c.caseRef,
            titleEn: c.titleEn,
            category: c.category,
            area: c.area,
            status: c.status,
          })),
        }),
      });
      const data = (await response.json()) as { analysis?: AiAnalysisResult; message?: string };
      if (!response.ok || !data.analysis) {
        throw new Error(data.message || 'AI analysis failed.');
      }
      setAnalysis(data.analysis);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to complete AI analysis.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSubmitCase() {
    if (!analysis) {
      await handleAnalyze();
      return;
    }
    setSubmitting(true);
    try {
      const hasArabic = /[\u0600-\u06FF]/.test(description);
      const created = await createCaseFromAnalysis({
        description,
        sourceLanguage: hasArabic ? 'ar' : 'en',
        intakeChannel: channel,
        analysis,
        locationHint,
        contactName,
        contactPhone,
        providers,
        obligations,
        attachSamplePhoto,
        uploadedFile,
      });
      setLastCreatedRef(created.caseRef);
      setDescription('');
      setLocationHint('');
      setContactPhone('');
      setUploadedFile(null);
      setAttachSamplePhoto(false);
      setAnalysis(null);
      onCaseCreated(created);
      onToast(
        isRtl
          ? `تم فتح الحالة برقم مرجعي ${created.caseRef} وإحالتها لبوابات التشغيل.`
          : `Case ${created.caseRef} opened and routed across SURA portals.`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to submit case.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGuestConfirm(caseItem: OperationalCase, confirmed: boolean) {
    setConfirmingCaseId(caseItem.id);
    try {
      await confirmGuestResolution(caseItem, confirmed);
      onToast(
        confirmed
          ? isRtl
            ? 'تم تأكيد وصول الحل وإغلاق البلاغ بنجاح.'
            : 'Resolution confirmed and case closed.'
          : isRtl
            ? 'تم تصعيد البلاغ تلقائياً للمشرف للمراجعة.'
            : 'Case escalated to supervisor for follow-up.',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update confirmation status.', 'error');
    } finally {
      setConfirmingCaseId(null);
    }
  }

  const matchedProvider = analysis
    ? providers.find((p) => p.id === analysis.suggestedProviderId)
    : undefined;
  const matchedObligation = analysis
    ? obligations.find((o) => o.id === analysis.matchedObligationId)
    : undefined;
  const duplicateCase = analysis
    ? cases.find((c) => c.id === analysis.possibleDuplicateCaseId)
    : undefined;

  return (
    <div className="space-y-8">
      {/* Compact calm architectural banner */}
      <section className="relative rounded-lg overflow-hidden bg-[#0B1F3A] text-white">
        <img
          src={HERO_ARCHITECTURE_IMAGE}
          alt="Makkah architectural limestone colonnade at blue hour"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071426]/95 via-[#0B1F3A]/85 to-[#0B1F3A]/55" />
        <div className="relative z-10 p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-[#99F6E4]">{t.pilgrimHeroEyebrow}</p>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight" style={{ textWrap: 'balance' }}>
              {t.pilgrimHeroTitle}
            </h1>
            <p className="text-sm text-[#E2E8F0] leading-relaxed">{t.pilgrimHeroSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleLoadDemo}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-md bg-white text-[#0B1F3A] hover:bg-[#F2EFE8] transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#0F766E]" />
            {t.loadDemoBtn}
          </button>
        </div>
      </section>

      {lastCreatedRef && (
        <div className="p-4 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] flex flex-wrap items-center justify-between gap-3 text-sm text-[#166534]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {isRtl ? 'تم تسجيل بلاغك وإصدار الرقم المرجعي:' : 'Report registered under reference:'}{' '}
              <strong className="font-mono tabular-nums">{lastCreatedRef}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const found = cases.find((c) => c.caseRef === lastCreatedRef);
              if (found) onOpenCase(found);
            }}
            className="text-xs font-medium underline hover:text-[#14532D]"
          >
            {isRtl ? 'عرض ملف الحالة' : 'Open case record'}
          </button>
        </div>
      )}

      {/* Main Composer + AI Triage Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Complaint Intake Form */}
        <div className="lg:col-span-7 bg-white border border-[#E0DAD0] rounded-lg p-6 space-y-5">
          {/* 5-Language Reporting Selector */}
          <div className="pb-4 border-b border-[#EFECE4] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div dir={pack.dir} className="space-y-0.5">
                <p className="text-xs font-medium text-[#0F766E]">{pack.hi}</p>
                <h2 className="text-base font-semibold text-[#0B1F3A]">{pack.reportTitle}</h2>
                <p className="text-xs text-[#64748B]">{pack.reportSub}</p>
              </div>
              <div
                className="flex flex-wrap items-center gap-1 p-1 bg-[#F2EFE8] rounded-md"
                role="tablist"
                aria-label="Pilgrim reporting language"
              >
                {(Object.keys(PILGRIM_LANG_PACKS) as PilgrimLangCode[]).map((code) => {
                  const active = pilgrimLang === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPilgrimLang(code)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#0B1F3A] shadow-xs'
                          : 'text-[#475569] hover:text-[#0B1F3A]'
                      }`}
                    >
                      {PILGRIM_LANG_PACKS[code].nativeLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2" dir={pack.dir}>
              {pack.examples.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    setDescription(example);
                    if (analysis) setAnalysis(null);
                  }}
                  className="text-xs px-2.5 py-1.5 rounded-md border border-[#E0DAD0] bg-[#FCFBF9] text-[#334155] hover:border-[#0F766E] hover:text-[#0B1F3A] transition-colors text-start"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="sura-report-text" className="text-sm font-semibold text-[#0B1F3A]">
              {t.reportLabel}
            </label>

            <div className="flex flex-wrap items-center gap-2">
              {description.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => voice.speakText('draft', description, pack.speechLocale)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#D8D1C5] bg-[#FCFBF9] text-[#0B1F3A] hover:bg-[#F2EFE8] transition-colors whitespace-nowrap"
                >
                  {voice.speakingId === 'draft' ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                      {isRtl ? 'إيقاف الصوت' : 'Stop Audio'}
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[#0F766E]" />
                      {isRtl ? 'استماع للنص' : 'Listen'}
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={voice.listening ? voice.stopListening : voice.startListening}
                disabled={voice.transcribing}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  voice.listening
                    ? 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]'
                    : 'border-[#0F766E] bg-[#0F766E] text-white hover:bg-[#115E59]'
                }`}
              >
                {voice.listening ? (
                  <>
                    <Square className="w-3 h-3 fill-current" />
                    <span>{isRtl ? 'إيقاف التحدث' : 'Stop Speaking'}</span>
                    <span className="font-mono tabular-nums text-[11px]">{voice.formattedTime}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" />
                    <span>
                      {voice.transcribing
                        ? t.voiceTranscribing
                        : isRtl
                          ? `التحدث الصوتي (${pack.nativeLabel})`
                          : `Speak (${pack.nativeLabel})`}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {voice.listening && (
            <div
              dir={pack.dir}
              className="px-3.5 py-2.5 rounded-md border border-[#99F6E4] bg-[#F0FDFA] text-xs text-[#115E59] flex flex-wrap items-center justify-between gap-2"
            >
              <span className="font-medium">
                {voice.interimText
                  ? voice.interimText
                  : isRtl
                    ? 'الميكروفون مفتوح — تحدث الآن وسيظهر كلامك مباشرةً في المربع...'
                    : 'Microphone active — speak now and words will appear live...'}
              </span>
              <span className="font-mono text-[11px] tabular-nums shrink-0">
                {voice.voiceEngine === 'live'
                  ? isRtl
                    ? 'تحويل فوري'
                    : 'Live'
                  : isRtl
                    ? 'تسجيل صوتي'
                    : 'Recording'}{' '}
                · {voice.formattedTime}
              </span>
            </div>
          )}

          <textarea
            id="sura-report-text"
            rows={5}
            dir={pack.dir}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (analysis) setAnalysis(null);
            }}
            placeholder={t.reportPlaceholder}
            className="w-full px-4 py-3 text-sm leading-relaxed text-[#0B1F3A] bg-[#FCFBF9] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#0F766E]"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="sura-channel" className="block text-xs font-medium text-[#475569]">
                {t.channelLabel}
              </label>
              <select
                id="sura-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as IntakeChannel)}
                className="w-full h-10 px-3 text-sm border border-[#D8D1C5] rounded-md bg-[#FCFBF9] text-[#0B1F3A]"
              >
                {(Object.keys(CHANNEL_LABELS) as IntakeChannel[]).map((ch) => (
                  <option key={ch} value={ch}>
                    {CHANNEL_LABELS[ch][lang]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sura-location" className="block text-xs font-medium text-[#475569]">
                {t.locationHintLabel}
              </label>
              <input
                id="sura-location"
                type="text"
                dir="auto"
                value={locationHint}
                onChange={(e) => setLocationHint(e.target.value)}
                placeholder={t.locationHintPlaceholder}
                className="w-full h-10 px-3 text-sm border border-[#D8D1C5] rounded-md bg-[#FCFBF9] text-[#0B1F3A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sura-name" className="block text-xs font-medium text-[#475569]">
                {t.contactNameLabel}
              </label>
              <input
                id="sura-name"
                type="text"
                dir="auto"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-[#D8D1C5] rounded-md bg-[#FCFBF9] text-[#0B1F3A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sura-phone" className="block text-xs font-medium text-[#475569]">
                {t.contactPhoneLabel}
              </label>
              <input
                id="sura-phone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+966 5X XXX XXXX"
                className="w-full h-10 px-3 text-sm font-mono border border-[#D8D1C5] rounded-md bg-[#FCFBF9] text-[#0B1F3A]"
              />
            </div>
          </div>

          {/* Evidence Attachments */}
          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[#D8D1C5] bg-[#FCFBF9] text-[#0B1F3A] hover:bg-[#F2EFE8] cursor-pointer transition-colors">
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
              <span>{t.samplePhotoAttach}</span>
            </label>
          </div>

          {attachSamplePhoto && (
            <div className="flex items-center gap-3 p-2.5 rounded-md bg-[#F7F5F0] border border-[#E5E0D6]">
              <img
                src={SAMPLE_HOTEL_EVIDENCE_IMAGE}
                alt="Sample hotel thermostat reading"
                referrerPolicy="no-referrer"
                className="w-16 h-12 rounded object-cover shrink-0"
              />
              <p className="text-xs text-[#475569]">
                {isRtl
                  ? 'صورة توضيحية تجريبية لدرجة حرارة الغرفة مرفقة لأغراض العرض.'
                  : 'Sample thermostat photograph attached for the hotel demonstration.'}
              </p>
            </div>
          )}

          {analysisError && (
            <div
              role="alert"
              className="p-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-xs text-[#991B1B] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{analysisError}</span>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing || submitting || description.trim().length < 5}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#0B1F3A] bg-white text-[#0B1F3A] hover:bg-[#F2EFE8] disabled:opacity-50 transition-colors"
            >
              <Layers className="w-4 h-4 text-[#0F766E]" />
              {analyzing ? t.analyzingBtn : t.analyzeBtn}
            </button>

            <button
              type="button"
              onClick={handleSubmitCase}
              disabled={!analysis || submitting || analyzing}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md bg-[#0F766E] text-white hover:bg-[#115E59] disabled:opacity-45 transition-colors"
            >
              <Send className="w-4 h-4" />
              {submitting ? t.submittingCaseBtn : t.submitCaseBtn}
            </button>
          </div>
        </div>

        {/* Live AI Assessment Preview */}
        <div className="lg:col-span-5 bg-white border border-[#E0DAD0] rounded-lg p-6 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E5E0D6]">
            <div>
              <h2 className="text-sm font-semibold text-[#0B1F3A]">{t.aiPreviewTitle}</h2>
              <p className="text-xs text-[#8C7A5B] mt-0.5">{t.aiAdvisoryTag}</p>
            </div>
            {analysis && (
              <button
                type="button"
                onClick={() =>
                  voice.speakText(
                    'ai_summary',
                    isRtl
                      ? `${analysis.titleAr}. ${analysis.summaryAr}`
                      : `${analysis.titleEn}. ${analysis.summaryEn}`,
                    isRtl ? 'ar-SA' : 'en-US',
                  )
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-[#D8D1C5] bg-[#FCFBF9] text-[#0B1F3A] hover:bg-[#F2EFE8] shrink-0"
              >
                {voice.speakingId === 'ai_summary' ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#0F766E]" />
                )}
                <span>{voice.speakingId === 'ai_summary' ? (isRtl ? 'إيقاف' : 'Stop') : (isRtl ? 'استماع' : 'Listen')}</span>
              </button>
            )}
          </div>

          {!analysis ? (
            <div className="py-10 text-center space-y-2 text-xs text-[#64748B]">
              <p className="max-w-xs mx-auto leading-relaxed">
                {isRtl
                  ? 'بعد كتابة البلاغ أو تحميل المثال العربي، اضغط على «تحليل بالذكاء الاصطناعي» لاستخلاص التصنيف والموقع ومزود الخدمة ونموذج الالتزام.'
                  : 'Write a report or load the Arabic hotel demo, then click "Analyze with AI" to extract category, location, suggested provider, and matching sample obligation.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div>
                <p className="text-[#64748B] mb-1">
                  {CATEGORY_LABELS[analysis.category][lang]} · {analysis.subCategory} ·{' '}
                  <span
                    className={
                      analysis.urgency === 'critical' || analysis.urgency === 'high'
                        ? 'font-semibold text-[#B91C1C]'
                        : 'font-medium text-[#0B1F3A]'
                    }
                  >
                    {URGENCY_LABELS[analysis.urgency][lang]}
                  </span>
                </p>
                <h3 className="text-base font-semibold text-[#0B1F3A]" dir="auto">
                  {isRtl ? analysis.titleAr : analysis.titleEn}
                </h3>
                <p className="text-[#475569] leading-relaxed mt-1" dir="auto">
                  {isRtl ? analysis.summaryAr : analysis.summaryEn}
                </p>
              </div>

              <div className="pt-3 border-t border-[#EFECE4] space-y-2">
                <p className="font-semibold text-[#0B1F3A]">{isRtl ? 'الموقع المستخلص' : 'Extracted location'}</p>
                <p className="text-[#334155]">
                  {analysis.area}
                  {analysis.locationDetail ? ` · ${analysis.locationDetail}` : ''}
                </p>
              </div>

              {analysis.extractedFacts.length > 0 && (
                <div className="pt-3 border-t border-[#EFECE4] space-y-1.5">
                  <p className="font-semibold text-[#0B1F3A]">{t.extractedFactsLabel}</p>
                  <ul className="space-y-1 text-[#334155] list-disc ps-4">
                    {analysis.extractedFacts.map((fact, idx) => (
                      <li key={idx} dir="auto">{fact}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-3 border-t border-[#EFECE4] space-y-1">
                <p className="font-semibold text-[#0B1F3A]">{t.suggestedProviderLabel}</p>
                <p className="text-[#0F766E] font-medium">
                  {matchedProvider
                    ? isRtl
                      ? matchedProvider.nameAr
                      : matchedProvider.nameEn
                    : isRtl
                      ? 'يتطلب تحديد المزود يدوياً من المشرف'
                      : 'Requires manual operator assignment'}
                </p>
              </div>

              <div className="pt-3 border-t border-[#EFECE4] space-y-1">
                <p className="font-semibold text-[#0B1F3A]">{t.matchedObligationLabel}</p>
                {matchedObligation ? (
                  <div className="text-[#334155] space-y-1">
                    <p className="font-mono text-[#0B1F3A]">
                      {matchedObligation.code} · {matchedObligation.slaHours}h SLA
                    </p>
                    <p className="leading-relaxed">
                      {isRtl ? matchedObligation.clauseSummaryAr : matchedObligation.clauseSummaryEn}
                    </p>
                  </div>
                ) : (
                  <p className="text-[#64748B]">
                    {isRtl ? 'لا يوجد بند نموذجي مطابق حالياً.' : 'No matching sample obligation template.'}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#EFECE4]">
                {duplicateCase ? (
                  <p className="text-[#B45309] font-medium">
                    {t.duplicateAlertLabel}: <span className="font-mono">{duplicateCase.caseRef}</span>
                  </p>
                ) : (
                  <p className="text-[#166534]">{t.noDuplicateLabel}</p>
                )}
              </div>

              <p className="text-[11px] text-[#8C7A5B] leading-relaxed pt-2 border-t border-[#EFECE4]">
                {analysis.disclaimer}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Localized Umrah 7-Night Package Terms Reference (Simulated) */}
      <section className="bg-white border border-[#E0DAD0] rounded-lg p-6 space-y-4" dir={pack.dir}>
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#EFECE4]">
          <h2 className="text-sm font-semibold text-[#0B1F3A]">{pack.pkgTitle}</h2>
          <span className="text-[11px] text-[#8C7A5B]">
            {isRtl ? 'بنود مرجعية للمحاكاة فقط' : 'Simulated reference clauses only'}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {PACKAGE_CLAUSES_META.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-md border border-[#E5E0D6] bg-[#FCFBF9] flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#0F766E]">{item.id}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#64748B]">{CATEGORY_LABELS[item.category][lang]}</span>
                    <button
                      type="button"
                      aria-label={isRtl ? 'استماع للبند' : 'Read clause aloud'}
                      onClick={() => voice.speakText(`clause_${item.id}`, pack.clauses[item.id], pack.speechLocale)}
                      className="p-1 rounded hover:bg-[#EDE9E0] text-[#0F766E]"
                    >
                      {voice.speakingId === `clause_${item.id}` ? (
                        <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[#1E293B] leading-relaxed">{pack.clauses[item.id]}</p>
              </div>
              <div className="pt-2 border-t border-[#EFECE4] text-[11px] text-[#64748B] space-y-0.5">
                <p className="font-medium text-[#0B1F3A]">
                  {isRtl ? item.providerAr : item.providerEn}
                </p>
                <p>{item.area}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pilgrim Live Tracker */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-[#0B1F3A]">{t.myCasesTitle}</h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={refQuery}
              onChange={(e) => setRefQuery(e.target.value)}
              placeholder={t.trackByRefPlaceholder}
              className="w-full h-9 ps-9 pe-3 text-xs border border-[#D8D1C5] rounded-md bg-white focus:outline-none focus:border-[#0F766E]"
            />
          </div>
        </div>

        {filteredCases.length === 0 ? (
          <div className="bg-white border border-[#E0DAD0] rounded-lg p-8 text-center text-sm text-[#64748B]">
            {t.noCasesYet}
          </div>
        ) : (
          <div className="bg-white border border-[#E0DAD0] rounded-lg divide-y divide-[#EFECE4]">
            {filteredCases.map((c) => {
              const sla = formatTimeRemaining(c.slaDeadlineMs, lang);
              const needsGuestConfirm =
                c.status === 'verification' || c.status === 'provider_response';
              const isBusy = confirmingCaseId === c.id;
              return (
                <div key={c.id} className="hover:bg-[#FAF8F4] transition-colors">
                  <button
                    type="button"
                    onClick={() => onOpenCase(c)}
                    className="w-full text-start px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                        <span className="font-mono font-medium text-[#0B1F3A] tabular-nums">{c.caseRef}</span>
                        <span aria-hidden="true">·</span>
                        <span>{CATEGORY_LABELS[c.category][lang]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{c.area}</span>
                      </div>
                      <p className="text-sm font-medium text-[#0B1F3A] truncate" dir="auto">
                        {isRtl ? c.titleAr : c.titleEn}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-xs shrink-0">
                      <span
                        className={`font-medium ${
                          c.status === 'resolved'
                            ? 'text-[#166534]'
                            : c.status === 'escalated'
                              ? 'text-[#B91C1C]'
                              : 'text-[#0F766E]'
                        }`}
                      >
                        {STATUS_LABELS[c.status][lang]}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                          c.status === 'resolved'
                            ? 'text-[#64748B]'
                            : sla.isOverdue
                              ? 'text-[#B91C1C]'
                              : 'text-[#475569]'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {c.status === 'resolved' ? (isRtl ? 'مغلق' : 'Closed') : sla.label}
                      </span>
                    </div>
                  </button>

                  {needsGuestConfirm && (
                    <div
                      dir={pack.dir}
                      className="px-5 pb-4 pt-1 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#E5E0D6] bg-[#FCFBF9]"
                    >
                      <span className="text-xs font-medium text-[#0B1F3A]">{pack.gotResolved}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleGuestConfirm(c, true)}
                          className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#166534] text-white hover:bg-[#14532D] disabled:opacity-50 transition-colors whitespace-nowrap"
                        >
                          {pack.yesLabel}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleGuestConfirm(c, false)}
                          className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#FCA5A5] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-50 transition-colors whitespace-nowrap"
                        >
                          {pack.noLabel}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
