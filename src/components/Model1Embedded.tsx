import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileUp,
  MapPin,
  Mic,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  User,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  formatTimeRemaining,
  STATUS_LABELS,
} from '@/src/lib/i18n';
import {
  HERO_ARCHITECTURE_IMAGE,
  SAMPLE_HOTEL_COMPLAINT_AR,
  SAMPLE_HOTEL_EVIDENCE_IMAGE,
} from '@/src/lib/sampleData';
import {
  createCaseFromAnalysis,
  sha256Short,
  submitProviderResponse,
} from '@/src/lib/caseService';
import type {
  AiAnalysisResult,
  Language,
  OperationalCase,
  ServiceObligation,
  ServiceProvider,
} from '@/src/types/sura';

type HostShell = 'nusuk' | 'tawakkalna';
type EmbeddedView = 'host_home' | 'sura_pilgrim' | 'sura_operator';

interface Model1EmbeddedProps {
  lang: Language;
  cases: OperationalCase[];
  providers: ServiceProvider[];
  obligations: ServiceObligation[];
  initialHost?: HostShell;
  onOpenCase: (caseItem: OperationalCase) => void;
  onRegisterPreview: (fileName: string, url: string) => void;
  onToast: (message: string, kind?: 'success' | 'error') => void;
}

export function Model1Embedded({
  lang,
  cases,
  providers,
  obligations,
  initialHost = 'nusuk',
  onOpenCase,
  onRegisterPreview,
  onToast,
}: Model1EmbeddedProps) {
  const isRtl = lang === 'ar';
  const [host, setHost] = useState<HostShell>(initialHost);
  const [view, setView] = useState<EmbeddedView>('host_home');
  const [tawakkalnaFilter, setTawakkalnaFilter] = useState<string>('all');
  const [hostSearch, setHostSearch] = useState('');

  // Embedded Pilgrim Reporting State
  const [description, setDescription] = useState('');
  const [locationHint, setLocationHint] = useState('');
  const [attachSamplePhoto, setAttachSamplePhoto] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{ file: File; checksum: string } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [analysis, setAnalysis] = useState<AiAnalysisResult | null>(null);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [trackRef, setTrackRef] = useState('');

  // Embedded Operator State
  const [operatorSelectedCaseId, setOperatorSelectedCaseId] = useState<string | null>(null);
  const [operatorResponse, setOperatorResponse] = useState('');
  const [operatorAttachSample, setOperatorAttachSample] = useState(true);
  const [operatorFile, setOperatorFile] = useState<{ file: File; checksum: string } | null>(null);
  const [operatorSubmitting, setOperatorSubmitting] = useState(false);

  const isNusuk = host === 'nusuk';

  // Host visual palette tokens inspired by attached reference images
  const accentBg = isNusuk ? 'bg-[#007B4A]' : 'bg-[#111827]';
  const accentBgHover = isNusuk ? 'hover:bg-[#00643C]' : 'hover:bg-[#1F2937]';
  const accentText = isNusuk ? 'text-[#007B4A]' : 'text-[#8C7316]';
  const accentBorder = isNusuk ? 'border-[#007B4A]' : 'border-[#111827]';
  const accentSoftBg = isNusuk ? 'bg-[#EFFAF4]' : 'bg-[#FBF9F1]';

  const notifications = useMemo(() => {
    return cases.slice(0, 4).map((c) => ({
      id: c.id,
      ref: c.caseRef,
      title: isRtl ? c.titleAr : c.titleEn,
      status: STATUS_LABELS[c.status][lang],
      time: new Date(c.updatedAt).toLocaleTimeString(isRtl ? 'ar-SA' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    }));
  }, [cases, isRtl, lang]);

  const filteredPilgrimCases = useMemo(() => {
    const q = trackRef.trim().toLowerCase();
    if (!q) return cases;
    return cases.filter(
      (c) =>
        c.caseRef.toLowerCase().includes(q) ||
        c.titleAr.toLowerCase().includes(q) ||
        c.titleEn.toLowerCase().includes(q),
    );
  }, [cases, trackRef]);

  const operatorQueue = useMemo(() => {
    return [...cases].sort((a, b) => a.slaDeadlineMs - b.slaDeadlineMs);
  }, [cases]);

  const activeOpCase =
    operatorQueue.find((c) => c.id === operatorSelectedCaseId) ||
    operatorQueue.find((c) => c.status !== 'resolved') ||
    operatorQueue[0] ||
    null;

  const opStats = useMemo(() => {
    const total = cases.length;
    const assigned = cases.filter((c) => c.status === 'assigned' || c.status === 'escalated').length;
    const resolved = cases.filter((c) => c.status === 'resolved').length;
    const overdue = cases.filter((c) => c.status !== 'resolved' && c.slaDeadlineMs < Date.now()).length;
    const onTimePct = total > 0 ? Math.round(((total - overdue) / total) * 100) : 100;
    return { total, assigned, resolved, overdue, onTimePct };
  }, [cases]);

  async function handleVoiceToggle() {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      onToast(isRtl ? 'المتصفح لا يدعم التسجيل الصوتي.' : 'Audio recording unavailable.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        setTranscribing(true);
        try {
          const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || '').split(',')[1] || '');
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          const res = await fetch('/api/ai/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioBase64: base64, mimeType: 'audio/webm', language: lang }),
          });
          const data = (await res.json()) as { transcript?: string; message?: string };
          if (!res.ok) throw new Error(data.message || 'Transcription failed.');
          if (data.transcript) {
            setDescription((prev) => (prev.trim() ? `${prev.trim()} ${data.transcript}` : data.transcript!));
            setAnalysis(null);
          }
        } catch (err) {
          onToast(err instanceof Error ? err.message : 'Voice error', 'error');
        } finally {
          setTranscribing(false);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      onToast(isRtl ? 'يرجى السماح بصلاحية الميكروفون.' : 'Microphone permission required.', 'error');
    }
  }

  async function handleAnalyzeAndSubmit() {
    if (description.trim().length < 5) {
      onToast(isRtl ? 'يرجى إدخال وصف البلاغ.' : 'Please describe the issue first.', 'error');
      return;
    }
    setAnalyzing(true);
    try {
      let currentAnalysis = analysis;
      if (!currentAnalysis) {
        const res = await fetch('/api/ai/analyze-complaint', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `${description.trim()}${locationHint ? `\nLocation: ${locationHint}` : ''}`,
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
            existingCases: cases.slice(0, 20).map((c) => ({
              id: c.id,
              caseRef: c.caseRef,
              titleEn: c.titleEn,
              category: c.category,
              area: c.area,
              status: c.status,
            })),
          }),
        });
        const data = (await res.json()) as { analysis?: AiAnalysisResult; message?: string };
        if (!res.ok || !data.analysis) throw new Error(data.message || 'AI triage failed.');
        currentAnalysis = data.analysis;
        setAnalysis(currentAnalysis);
      }

      setSubmitting(true);
      const hasAr = /[\u0600-\u06FF]/.test(description);
      const created = await createCaseFromAnalysis({
        description,
        sourceLanguage: hasAr ? 'ar' : 'en',
        intakeChannel: host === 'nusuk' ? 'simulated_nusuk' : 'simulated_tawakkalna',
        analysis: currentAnalysis,
        locationHint,
        providers,
        obligations,
        attachSamplePhoto,
        uploadedFile,
      });
      setDescription('');
      setLocationHint('');
      setAnalysis(null);
      setAttachSamplePhoto(false);
      setUploadedFile(null);
      onToast(
        isRtl
          ? `تم فتح البلاغ داخل الخدمة المدمجة برقم ${created.caseRef}.`
          : `Report submitted through embedded SURA: ${created.caseRef}.`,
      );
      onOpenCase(created);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Submission error.', 'error');
    } finally {
      setAnalyzing(false);
      setSubmitting(false);
    }
  }

  async function handleOperatorRespond() {
    if (!activeOpCase || operatorResponse.trim().length < 10) {
      onToast(isRtl ? 'يرجى كتابة رد واضح (10 أحرف على الأقل).' : 'Please enter a corrective response.', 'error');
      return;
    }
    setOperatorSubmitting(true);
    try {
      await submitProviderResponse({
        caseItem: activeOpCase,
        responseText: operatorResponse,
        providerLabel:
          (isRtl ? activeOpCase.providerNameAr : activeOpCase.providerNameEn) || 'Embedded Operator Desk',
        evidenceCaption: isRtl ? 'إثبات معالجة مرفوع عبر الخدمة المدمجة' : 'Proof of resolution uploaded via embedded host desk',
        attachSamplePhoto: operatorAttachSample,
        uploadedFile: operatorFile,
      });
      setOperatorResponse('');
      setOperatorFile(null);
      onToast(isRtl ? 'تم إرسال الرد وتحديث الحالة في قاعدة البيانات المشتركة.' : 'Resolution response saved to shared database.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to respond.', 'error');
    } finally {
      setOperatorSubmitting(false);
    }
  }

  const tawakkalnaServices = [
    {
      id: 'srv_sura_pilgrim',
      cat: 'reports',
      titleAr: 'سُرى — بلاغات ضيوف الرحمن',
      titleEn: 'SURA — Pilgrim Reports',
      agencyAr: 'خدمة مدمجة مقترحة (محاكاة)',
      agencyEn: 'Proposed embedded service (Simulated)',
      color: 'bg-[#0F766E]',
      action: () => setView('sura_pilgrim'),
      featured: true,
    },
    {
      id: 'srv_sura_ops',
      cat: 'reports',
      titleAr: 'سُرى — منصة المشغّلين ومزودي الخدمة',
      titleEn: 'SURA — Operator Response Desk',
      agencyAr: 'للمشغلين المعتمدين فقط (محاكاة)',
      agencyEn: 'Authenticated operators only (Simulated)',
      color: 'bg-[#0B1F3A]',
      action: () => setView('sura_operator'),
      featured: true,
    },
    {
      id: 'srv_permits',
      cat: 'hajj',
      titleAr: 'استعراض التصاريح والمواعيد',
      titleEn: 'Permits & Appointments Viewer',
      agencyAr: 'عنصر محاكاة ضمن الدليل',
      agencyEn: 'Simulated catalog item',
      color: 'bg-[#8C7316]',
      action: () => onToast(isRtl ? 'هذه خدمة محاكاة توضيحية للواجهة المضيفة فقط.' : 'Simulated host catalog tile for layout demonstration.'),
      featured: false,
    },
    {
      id: 'srv_guidance',
      cat: 'awareness',
      titleAr: 'الدليل الإرشادي والتوعوي',
      titleEn: 'Field Guidance & Awareness',
      agencyAr: 'عنصر محاكاة ضمن الدليل',
      agencyEn: 'Simulated catalog item',
      color: 'bg-[#1D6B87]',
      action: () => onToast(isRtl ? 'هذه خدمة محاكاة توضيحية للواجهة المضيفة فقط.' : 'Simulated host catalog tile for layout demonstration.'),
      featured: false,
    },
  ].filter((item) => {
    if (tawakkalnaFilter !== 'all' && item.cat !== tawakkalnaFilter) return false;
    if (hostSearch.trim()) {
      const q = hostSearch.toLowerCase();
      return (
        item.titleAr.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Prototype Control Strip (outside the simulated host chrome) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E0DAD0]">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">
            {isRtl ? 'النموذج الأول · خدمة مدمجة داخل تطبيق قائم' : 'Model 1 · SURA Embedded Inside an Existing Application'}
          </p>
          <h1 className="text-2xl font-semibold text-[#0B1F3A] tracking-tight">
            {isRtl ? 'معاينة سُرى كخدمة أصلية داخل البوابة المضيفة' : 'Native Host Portal Integration Prototype'}
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            {isRtl
              ? 'نموذج محاكاة مستوحى بصرياً من المنصات الرقمية السعودية — لا يوجد أي ربط حكومي فعلي.'
              : 'Visually inspired simulated host shells — no actual government portal connection exists.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#EDE9E0] rounded-lg">
            <button
              type="button"
              onClick={() => { setHost('nusuk'); setView('host_home'); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                host === 'nusuk' ? 'bg-white text-[#007B4A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              {isRtl ? 'بيئة مستوحاة من نسك' : 'Nusuk-Inspired Shell'}
            </button>
            <button
              type="button"
              onClick={() => { setHost('tawakkalna'); setView('host_home'); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                host === 'tawakkalna' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#475569]'
              }`}
            >
              {isRtl ? 'بيئة مستوحاة من توكلنا' : 'Tawakkalna-Inspired Shell'}
            </button>
          </div>
        </div>
      </div>

      {/* SIMULATED HOST APPLICATION FRAME */}
      <div className="rounded-xl overflow-hidden border border-[#D8D1C5] bg-white shadow-sm">
        {/* Host App Header */}
        <div className="bg-white border-b border-[#E5E7EB] px-5 md:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setView('host_home')}
              className="flex items-center gap-2.5 text-start"
            >
              <span
                className={`w-8 h-8 rounded-md flex items-center justify-center text-white font-semibold text-xs ${
                  isNusuk ? 'bg-[#A68B5B]' : 'bg-[#0F766E]'
                }`}
              >
                {isNusuk ? 'ن' : 'ت'}
              </span>
              <span className="font-semibold text-sm text-[#111827] whitespace-nowrap">
                {isNusuk
                  ? isRtl
                    ? 'نسك · معاينة محاكاة'
                    : 'Nusuk · Simulated Host'
                  : isRtl
                    ? 'توكلنا · معاينة محاكاة'
                    : 'Tawakkalna · Simulated Host'}
              </span>
            </button>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[#374151]">
            <button
              type="button"
              onClick={() => setView('host_home')}
              className={`hover:text-[#111827] whitespace-nowrap ${view === 'host_home' ? `font-semibold ${accentText}` : ''}`}
            >
              {isRtl ? 'الرئيسية والخدمات' : 'Home & Services'}
            </button>
            <button
              type="button"
              onClick={() => setView('sura_pilgrim')}
              className={`hover:text-[#111827] whitespace-nowrap ${view === 'sura_pilgrim' ? `font-semibold ${accentText}` : ''}`}
            >
              {isRtl ? 'سُرى (ضيف الرحمن)' : 'SURA (Pilgrim)'}
            </button>
            <button
              type="button"
              onClick={() => setView('sura_operator')}
              className={`hover:text-[#111827] whitespace-nowrap ${view === 'sura_operator' ? `font-semibold ${accentText}` : ''}`}
            >
              {isRtl ? 'سُرى (المشغّل)' : 'SURA (Operator)'}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {view !== 'host_home' && (
              <button
                type="button"
                onClick={() => setView('host_home')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#374151] border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] whitespace-nowrap"
              >
                {isRtl ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                {isRtl ? 'دليل الخدمات' : 'Host Services'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setView(view === 'sura_operator' ? 'sura_pilgrim' : 'sura_operator')}
              className={`px-3.5 py-2 text-xs font-medium text-white rounded-md transition-colors whitespace-nowrap ${accentBg} ${accentBgHover}`}
            >
              {view === 'sura_operator'
                ? isRtl
                  ? 'التبديل لضيف الرحمن'
                  : 'Switch to Pilgrim'
                : isRtl
                  ? 'بوابة المشغّل'
                  : 'Operator View'}
            </button>
          </div>
        </div>

        {/* HOST HOME VIEW — NUSUK-INSPIRED */}
        {view === 'host_home' && host === 'nusuk' && (
          <div className="bg-[#FCFCFB]">
            {/* Compact Hero Search Strip */}
            <div className="relative bg-[#10211B] px-6 md:px-10 py-10 text-white">
              <img
                src={HERO_ARCHITECTURE_IMAGE}
                alt="Architectural corridor"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-25"
              />
              <div className="relative z-10 max-w-3xl mx-auto space-y-4">
                <div className="flex bg-white rounded-md p-1.5 items-center gap-2 shadow-sm">
                  <Search className="w-4 h-4 text-[#6B7280] ms-2 shrink-0" />
                  <input
                    type="text"
                    value={hostSearch}
                    onChange={(e) => setHostSearch(e.target.value)}
                    placeholder={
                      isRtl
                        ? 'اكتب سؤالك أو اسم الخدمة، مثل: بلاغ سُرى أو متابعة شكوى...'
                        : 'Search services, e.g. SURA service report or complaint tracking...'
                    }
                    className="flex-1 text-sm text-[#111827] bg-transparent px-2 py-1.5 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setView('sura_pilgrim')}
                    className="px-4 py-2 text-xs font-medium bg-[#007B4A] text-white rounded hover:bg-[#00643C] whitespace-nowrap"
                  >
                    {isRtl ? 'افتح سُرى' : 'Open SURA'}
                  </button>
                </div>
                <p className="text-xs text-[#D1FAE5] text-center">
                  {isRtl
                    ? 'بيئة محاكاة مستوحاة من تجربة المستخدم في المنصات الرسمية — خدمة سُرى مدمجة كخدمة أصلية'
                    : 'Simulated host experience inspired by Nusuk — SURA is embedded as a native service module'}
                </p>
              </div>
            </div>

            {/* Light Mint Promotional Strip */}
            <div className="bg-[#EFFAF4] border-b border-[#D1FAE5] px-6 md:px-10 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-[#007B4A]">
                  {isRtl ? 'خدمة جديدة مدمجة (نموذج تجريبي)' : 'Embedded Service Module (Prototype)'}
                </p>
                <p className="text-sm font-semibold text-[#111827]">
                  {isRtl
                    ? 'سُرى — تقديم البلاغات الذكية ومتابعة التزامات مزودي الخدمة'
                    : 'SURA — Smart Service Reporting & Provider Accountability'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('sura_pilgrim')}
                className="px-4 py-2 text-xs font-medium rounded-md bg-[#007B4A] text-white hover:bg-[#00643C] whitespace-nowrap"
              >
                {isRtl ? 'تقديم بلاغ الآن' : 'Launch SURA Service'}
              </button>
            </div>

            {/* Role Selector Cards inspired directly by attached screenshot ("ما الذي تخطط له؟") */}
            <div className="max-w-5xl mx-auto px-6 md:px-10 py-10 space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-[#111827]">
                  {isRtl ? 'ما الذي تخطط له؟' : 'Select Your Service Track'}
                </h2>
                <p className="text-sm text-[#6B7280] mt-1">
                  {isRtl
                    ? 'اختر الفئة لفتح خدمة سُرى بالصلاحيات والواجهة المناسبة.'
                    : 'Choose a track to launch SURA with the corresponding embedded workspace.'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <button
                  type="button"
                  onClick={() => setView('sura_pilgrim')}
                  className="text-start p-6 rounded-lg border-2 border-[#007B4A] bg-white hover:bg-[#EFFAF4]/50 transition-colors space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-md bg-[#EFFAF4] text-[#007B4A] flex items-center justify-center">
                      <User className="w-5 h-5" />
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-[#007B4A]" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-[#111827]">
                      {isRtl ? 'أفراد · ضيف الرحمن' : 'Individuals · Pilgrim'}
                    </h3>
                    <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
                      {isRtl
                        ? 'تقديم البلاغات بالكتابة أو الصوت، إرفاق الصور، تحديد الموقع وتتبع رقم المرجع.'
                        : 'Submit complaints via text or voice, attach photos, pin location, and track reference status.'}
                    </p>
                  </div>
                  <p className="text-xs font-medium text-[#007B4A]">
                    {isRtl ? 'افتح خدمة بلاغات سُرى ←' : 'Open SURA Reporting →'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setView('sura_operator')}
                  className="text-start p-6 rounded-lg border border-[#D1D5DB] bg-white hover:border-[#0B1F3A] hover:bg-[#F9FAFB] transition-colors space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-md bg-[#F3F4F6] text-[#111827] flex items-center justify-center">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-medium text-[#6B7280]">
                      {isRtl ? 'مسار الأعمال' : 'Business Track'}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-[#111827]">
                      {isRtl ? 'أعمال · المشغّل ومزود الخدمة' : 'Business · Operator & Provider'}
                    </h3>
                    <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
                      {isRtl
                        ? 'استقبال البلاغات المسندة، توثيق المعالجة، رفع الإثباتات ومتابعة التزامات SLA.'
                        : 'Receive assigned cases, respond with resolution evidence, and track SLA compliance.'}
                    </p>
                  </div>
                  <p className="text-xs font-medium text-[#111827]">
                    {isRtl ? 'افتح لوحة المشغّل ←' : 'Open Operator Console →'}
                  </p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* HOST HOME VIEW — TAWAKKALNA-INSPIRED */}
        {view === 'host_home' && host === 'tawakkalna' && (
          <div className="bg-white">
            {/* Warm Ochre-Gold Category Banner */}
            <div className="px-6 md:px-10 pt-6">
              <div className="rounded-xl bg-gradient-to-l from-[#9D851B] via-[#8B7417] to-[#6E5C12] px-8 py-10 text-white flex items-center justify-between gap-6">
                <div className="space-y-1.5">
                  <p className="text-xs text-[#FEF3C7]">
                    {isRtl ? 'دليل الخدمات · محاكاة بصرية' : 'Services Catalog · Simulated Host'}
                  </p>
                  <h2 className="text-2xl md:text-3xl font-semibold">
                    {isRtl ? 'الدينية وخدمات الحج والعمرة' : 'Religious & Hajj Services'}
                  </h2>
                </div>
                <Building2 className="w-16 h-16 text-white/25 hidden sm:block" />
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="max-w-5xl mx-auto px-6 md:px-10 py-6 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
                  { id: 'reports', labelAr: 'البلاغات والرقابة', labelEn: 'Reports & Oversight' },
                  { id: 'hajj', labelAr: 'الحج والعمرة', labelEn: 'Hajj & Umrah' },
                  { id: 'awareness', labelAr: 'التوعية والتطوع', labelEn: 'Awareness & Guidance' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setTawakkalnaFilter(cat.id)}
                    className={`px-4 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap ${
                      tawakkalnaFilter === cat.id
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-[#F9FAFB] text-[#374151] border-[#E5E7EB] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    {isRtl ? cat.labelAr : cat.labelEn}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-[#111827]">
                  {isRtl ? 'خدمات البلاغات والمتابعة التشغيلية' : 'Operational Reporting & Support Services'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {tawakkalnaServices.map((srv) => (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={srv.action}
                      className={`text-start p-5 rounded-lg border transition-colors flex items-center gap-4 ${
                        srv.featured
                          ? 'border-[#D1D5DB] hover:border-[#0F766E] bg-white'
                          : 'border-[#E5E7EB] bg-[#FAFAFA] hover:bg-[#F3F4F6]'
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-full ${srv.color} text-white flex items-center justify-center shrink-0 font-semibold text-sm`}>
                        {srv.featured ? 'س' : '·'}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-[#111827] truncate">
                          {isRtl ? srv.titleAr : srv.titleEn}
                        </p>
                        <p className="text-xs text-[#6B7280] truncate">
                          {isRtl ? srv.agencyAr : srv.agencyEn}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EMBEDDED VIEW A: ORDINARY USER / PILGRIM */}
        {view === 'sura_pilgrim' && (
          <div className="bg-[#F9FAFB] p-6 md:p-8 space-y-6">
            {/* Native breadcrumb */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B7280]">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setView('host_home')} className="hover:underline">
                  {isNusuk ? (isRtl ? 'نسك' : 'Nusuk') : (isRtl ? 'توكلنا' : 'Tawakkalna')}
                </button>
                <span>/</span>
                <span className={`font-semibold ${accentText}`}>
                  {isRtl ? 'سُرى — بلاغات ضيف الرحمن' : 'SURA — Pilgrim Service Reporting'}
                </span>
              </div>
              <span className="text-[#8C7A5B]">
                {isRtl ? 'دور المستخدم: ضيف الرحمن' : 'Role Experience: Ordinary User / Pilgrim'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Simple accessible reporting form */}
              <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-[#111827]">
                      {isRtl ? 'تقديم بلاغ خدمة جديد' : 'Submit a Service Complaint'}
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      {isRtl ? 'مدعوم بمحرك التحليل الذكي وقاعدة بيانات سُرى المشتركة.' : 'Connected directly to SURA AI triage and shared case database.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDescription(SAMPLE_HOTEL_COMPLAINT_AR);
                      setLocationHint('Ajyad, Makkah · Room 412');
                      setAttachSamplePhoto(true);
                      setAnalysis(null);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border ${accentBorder} ${accentText} ${accentSoftBg}`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {isRtl ? 'مثال بلاغ فندقي' : 'Arabic Hotel Demo'}
                  </button>
                </div>

                <textarea
                  rows={4}
                  dir="auto"
                  value={description}
                  onChange={(e) => { setDescription(e.target.value); setAnalysis(null); }}
                  placeholder={isRtl ? 'صف المشكلة أو الملاحظة الخدمية بوضوح...' : 'Describe the service issue in Arabic or English...'}
                  className="w-full p-3.5 text-sm border border-[#D1D5DB] rounded-md bg-[#FCFBF9] focus:outline-none focus:border-[#0F766E]"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#6B7280] absolute top-1/2 -translate-y-1/2 start-3" />
                    <input
                      type="text"
                      value={locationHint}
                      onChange={(e) => setLocationHint(e.target.value)}
                      placeholder={isRtl ? 'الموقع أو الفندق (مثل: أجياد)' : 'Location / Hotel (e.g. Ajyad)'}
                      className="w-full h-10 ps-9 pe-3 text-xs border border-[#D1D5DB] rounded-md bg-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleVoiceToggle}
                    disabled={transcribing}
                    className={`h-10 inline-flex items-center justify-center gap-2 px-3 text-xs font-medium rounded-md border ${
                      recording
                        ? 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]'
                        : 'border-[#D1D5DB] bg-white text-[#111827] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    {recording ? <Square className="w-3 h-3 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                    {recording
                      ? isRtl ? 'إيقاف وتحويل لنص' : 'Stop & Transcribe'
                      : transcribing
                        ? isRtl ? 'جاري التحويل...' : 'Transcribing...'
                        : isRtl ? 'إبلاغ بالصوت' : 'Voice Report'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[#D1D5DB] bg-white cursor-pointer">
                    <FileUp className="w-3.5 h-3.5" />
                    <span>{uploadedFile ? uploadedFile.file.name : isRtl ? 'إرفاق صورة أو دليل' : 'Attach evidence'}</span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const checksum = await sha256Short(file);
                        setUploadedFile({ file, checksum });
                        if (file.type.startsWith('image/')) onRegisterPreview(file.name, URL.createObjectURL(file));
                      }}
                    />
                  </label>

                  <label className="inline-flex items-center gap-2 text-[#4B5563] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={attachSamplePhoto}
                      onChange={(e) => setAttachSamplePhoto(e.target.checked)}
                    />
                    <span>{isRtl ? 'إرفاق صورة تكييف تجريبية' : 'Attach sample photo'}</span>
                  </label>
                </div>

                <button
                  type="button"
                  disabled={analyzing || submitting || description.trim().length < 5}
                  onClick={handleAnalyzeAndSubmit}
                  className={`w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-medium text-white rounded-md disabled:opacity-50 ${accentBg} ${accentBgHover}`}
                >
                  <Send className="w-4 h-4" />
                  {analyzing || submitting
                    ? isRtl ? 'جاري التحليل وتسجيل البلاغ...' : 'Analyzing & Submitting...'
                    : isRtl ? 'تحليل وإرسال البلاغ' : 'Analyze & Submit Report'}
                </button>
              </div>

              {/* Notifications + Previous Reports */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
                    <Bell className="w-4 h-4 text-[#0F766E]" />
                    <span>{isRtl ? 'تحديثات وإشعارات الحالة' : 'Status Updates & Notifications'}</span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#6B7280]">{isRtl ? 'لا توجد إشعارات جديدة.' : 'No notifications yet.'}</p>
                  ) : (
                    <ul className="divide-y divide-[#F3F4F6] text-xs">
                      {notifications.map((n) => (
                        <li key={n.id} className="py-2.5 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-mono text-[#111827]">{n.ref}</p>
                            <p className="text-[#4B5563] truncate" dir="auto">{n.title}</p>
                          </div>
                          <div className="text-end shrink-0">
                            <p className={`font-medium ${accentText}`}>{n.status}</p>
                            <p className="text-[11px] font-mono text-[#9CA3AF]">{n.time}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#111827]">
                      {isRtl ? 'تتبع البلاغات السابقة' : 'Track Previous Reports'}
                    </h3>
                    <input
                      type="text"
                      value={trackRef}
                      onChange={(e) => setTrackRef(e.target.value)}
                      placeholder={isRtl ? 'بحث بالمرجع' : 'Reference ID'}
                      className="h-7 px-2 text-[11px] border border-[#D1D5DB] rounded w-32"
                    />
                  </div>
                  <div className="divide-y divide-[#F3F4F6] max-h-56 overflow-y-auto">
                    {filteredPilgrimCases.slice(0, 8).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onOpenCase(c)}
                        className="w-full text-start py-2.5 hover:bg-[#F9FAFB] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-medium text-[#111827]">{c.caseRef}</span>
                          <p className="text-[#4B5563] truncate" dir="auto">{isRtl ? c.titleAr : c.titleEn}</p>
                        </div>
                        <span className="text-[#0F766E] shrink-0">{STATUS_LABELS[c.status][lang]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EMBEDDED VIEW B: SERVICE OPERATOR / PROVIDER (COMPLETELY DISTINCT INTERFACE) */}
        {view === 'sura_operator' && (
          <div className="bg-[#F4F6F9] p-6 md:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#475569]">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setView('host_home')} className="hover:underline">
                  {isNusuk ? (isRtl ? 'نسك أعمال' : 'Nusuk Business') : (isRtl ? 'بوابة توكلنا للمشغلين' : 'Tawakkalna Operators')}
                </button>
                <span>/</span>
                <span className="font-semibold text-[#0B1F3A]">
                  {isRtl ? 'سُرى — مساحة المشغّل ومزود الخدمة' : 'SURA — Operator & Provider Workspace'}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[#0F766E] font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                {isRtl ? 'واجهة تشغيلية منفصلة عن نموذج الإبلاغ' : 'Separate Operational Console'}
              </span>
            </div>

            {/* Operator KPIs */}
            <div className="bg-white border border-[#DCE1E8] rounded-lg grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#ECEFF3]">
              <div className="p-4">
                <p className="text-xs text-[#64748B]">{isRtl ? 'الحالات المسندة' : 'Assigned Queue'}</p>
                <p className="text-2xl font-mono font-semibold text-[#0B1F3A] tabular-nums">{opStats.assigned}</p>
              </div>
              <div className="p-4">
                <p className="text-xs text-[#64748B]">{isRtl ? 'تم الإغلاق' : 'Resolved'}</p>
                <p className="text-2xl font-mono font-semibold text-[#166534] tabular-nums">{opStats.resolved}</p>
              </div>
              <div className="p-4">
                <p className="text-xs text-[#64748B]">{isRtl ? 'تجاوز SLA' : 'Overdue SLA'}</p>
                <p className={`text-2xl font-mono font-semibold tabular-nums ${opStats.overdue > 0 ? 'text-[#B91C1C]' : 'text-[#0B1F3A]'}`}>
                  {opStats.overdue}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-[#64748B]">{isRtl ? 'الالتزام بالمهلة' : 'SLA On-Time'}</p>
                <p className="text-2xl font-mono font-semibold text-[#0F766E] tabular-nums">{opStats.onTimePct}%</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Assigned queue */}
              <div className="lg:col-span-5 bg-white border border-[#DCE1E8] rounded-lg divide-y divide-[#ECEFF3] max-h-[460px] overflow-y-auto">
                {operatorQueue.length === 0 ? (
                  <p className="p-6 text-xs text-[#64748B] text-center">
                    {isRtl ? 'لا توجد حالات مسندة حالياً.' : 'No operational cases in queue.'}
                  </p>
                ) : (
                  operatorQueue.map((c) => {
                    const sla = formatTimeRemaining(c.slaDeadlineMs, lang);
                    const isSel = activeOpCase?.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setOperatorSelectedCaseId(c.id)}
                        className={`w-full text-start p-4 space-y-1 transition-colors ${isSel ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'}`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-medium text-[#0B1F3A]">{c.caseRef}</span>
                          <span className={c.status === 'resolved' ? 'text-[#166534]' : sla.isOverdue ? 'text-[#B91C1C] font-medium' : 'text-[#0F766E]'}>
                            {c.status === 'resolved' ? STATUS_LABELS.resolved[lang] : sla.label}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-[#0B1F3A] truncate" dir="auto">
                          {isRtl ? c.titleAr : c.titleEn}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {CATEGORY_LABELS[c.category][lang]} · {c.area}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Response & Proof Upload Workspace */}
              <div className="lg:col-span-7 bg-white border border-[#DCE1E8] rounded-lg p-6 space-y-4">
                {!activeOpCase ? (
                  <p className="text-xs text-[#64748B] text-center py-8">
                    {isRtl ? 'اختر حالة للمراجعة والرد.' : 'Select a case to review and respond.'}
                  </p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#ECEFF3]">
                      <div>
                        <p className="text-xs font-mono text-[#64748B]">{activeOpCase.caseRef}</p>
                        <h3 className="text-base font-semibold text-[#0B1F3A]" dir="auto">
                          {isRtl ? activeOpCase.titleAr : activeOpCase.titleEn}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenCase(activeOpCase)}
                        className="text-xs font-medium text-[#0F766E] hover:underline"
                      >
                        {isRtl ? 'تفاصيل وسجل التدقيق' : 'Full Record & Audit Trail'}
                      </button>
                    </div>

                    <p className="text-xs text-[#334155] leading-relaxed bg-[#F8FAFC] p-3.5 rounded border border-[#E2E8F0]" dir="auto">
                      {activeOpCase.description}
                    </p>

                    <div className="flex items-center gap-2 text-xs text-[#475569]">
                      <Clock className="w-3.5 h-3.5 text-[#0F766E]" />
                      <span>
                        {isRtl ? `المهلة المحددة: ${activeOpCase.slaHours} ساعات` : `Configured SLA Target: ${activeOpCase.slaHours}h`}
                      </span>
                    </div>

                    {activeOpCase.status === 'resolved' ? (
                      <div className="p-3.5 rounded bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534]">
                        {isRtl ? 'تم التحقق وإغلاق هذه الحالة.' : 'Case verified and resolved.'}
                      </div>
                    ) : (
                      <div className="space-y-3 pt-2 border-t border-[#ECEFF3]">
                        <textarea
                          rows={3}
                          dir="auto"
                          value={operatorResponse}
                          onChange={(e) => setOperatorResponse(e.target.value)}
                          placeholder={isRtl ? 'اكتب الإجراء التصحيحي المتخذ ونتيجة المعالجة...' : 'Document corrective action and resolution proof...'}
                          className="w-full p-3 text-sm border border-[#CBD5E1] rounded-md bg-[#FCFBF9]"
                        />

                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-[#CBD5E1] bg-white cursor-pointer">
                            <FileUp className="w-3.5 h-3.5" />
                            <span>{operatorFile ? operatorFile.file.name : isRtl ? 'رفع إثبات المعالجة' : 'Upload proof'}</span>
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const checksum = await sha256Short(file);
                                setOperatorFile({ file, checksum });
                                if (file.type.startsWith('image/')) onRegisterPreview(file.name, URL.createObjectURL(file));
                              }}
                            />
                          </label>
                          <label className="inline-flex items-center gap-2 text-[#475569] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={operatorAttachSample}
                              onChange={(e) => setOperatorAttachSample(e.target.checked)}
                            />
                            <span>{isRtl ? 'إرفاق صورة الفحص' : 'Attach sample proof photo'}</span>
                          </label>
                        </div>

                        {operatorAttachSample && (
                          <img
                            src={SAMPLE_HOTEL_EVIDENCE_IMAGE}
                            alt="Sample proof"
                            referrerPolicy="no-referrer"
                            className="w-28 h-20 object-cover rounded border border-[#E2E8F0]"
                          />
                        )}

                        <button
                          type="button"
                          disabled={operatorSubmitting}
                          onClick={handleOperatorRespond}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[#0B1F3A] text-white hover:bg-[#132B4C] disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" />
                          {operatorSubmitting
                            ? isRtl ? 'جاري التحديث...' : 'Saving...'
                            : isRtl ? 'إرسال الرد وإثبات المعالجة' : 'Submit Response & Proof'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
