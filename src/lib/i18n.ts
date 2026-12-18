import type { CaseCategory, CaseStatus, CaseUrgency, IntakeChannel, Language } from '@/src/types/sura';

export const STATUS_ORDER: CaseStatus[] = [
  'received',
  'ai_analyzed',
  'classified',
  'assigned',
  'provider_response',
  'verification',
  'resolved',
];

export const CATEGORY_LABELS: Record<CaseCategory, { en: string; ar: string }> = {
  accommodation: { en: 'Accommodation', ar: 'الإسكان والفنادق' },
  transport: { en: 'Transport', ar: 'النقل والمواصلات' },
  catering: { en: 'Catering', ar: 'الإعاشة والضيافة' },
  guidance: { en: 'Guidance', ar: 'الإرشاد والتوجيه' },
  sanitation: { en: 'Sanitation', ar: 'النظافة والبيئة' },
  medical: { en: 'Medical Support', ar: 'الدعم الصحي' },
  safety: { en: 'Safety & Crowd', ar: 'السلامة والحشود' },
  other: { en: 'General Service', ar: 'خدمات عامة' },
};

export const URGENCY_LABELS: Record<CaseUrgency, { en: string; ar: string }> = {
  critical: { en: 'Critical', ar: 'حرج' },
  high: { en: 'High', ar: 'عاجل' },
  medium: { en: 'Medium', ar: 'متوسط' },
  low: { en: 'Low', ar: 'منخفض' },
};

export const STATUS_LABELS: Record<CaseStatus, { en: string; ar: string }> = {
  received: { en: 'Received', ar: 'تم الاستلام' },
  ai_analyzed: { en: 'AI Analyzed', ar: 'تم التحليل الذكي' },
  classified: { en: 'Classified', ar: 'مصنّف' },
  assigned: { en: 'Assigned', ar: 'مُحال للمزود' },
  provider_response: { en: 'Provider Responded', ar: 'استجابة المزود' },
  verification: { en: 'Under Verification', ar: 'قيد التحقق' },
  resolved: { en: 'Resolved', ar: 'تم الإغلاق' },
  escalated: { en: 'Escalated', ar: 'مُصعّد' },
};

export const CHANNEL_LABELS: Record<IntakeChannel, { en: string; ar: string }> = {
  web_text: { en: 'SURA Web Report', ar: 'بلاغ ويب سُرى' },
  voice: { en: 'Voice Report', ar: 'بلاغ صوتي' },
  simulated_nusuk: { en: 'Nusuk (Simulated)', ar: 'نسك (محاكاة)' },
  simulated_1966: { en: '1966 Channel (Simulated)', ar: 'قناة 1966 (محاكاة)' },
  simulated_tawakkalna: { en: 'Tawakkalna (Simulated)', ar: 'توكلنا (محاكاة)' },
};

export const MULTILINGUAL_ROADMAP = [
  { code: 'ar', label: 'العربية', active: true },
  { code: 'en', label: 'English', active: true },
  { code: 'ur', label: 'اردو', active: false },
  { code: 'id', label: 'Bahasa', active: false },
  { code: 'fr', label: 'Français', active: false },
  { code: 'tr', label: 'Türkçe', active: false },
];

export const UI_TEXT = {
  en: {
    brandName: 'SURA',
    brandArabic: 'سُرى',
    navPilgrim: 'Pilgrim Portal',
    navOps: 'Operations Center',
    navProvider: 'Provider Portal',
    navIntegrations: 'Ecosystem',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign out',
    simulatedNotice: 'Simulated demonstration environment — sample providers, SLA templates, and proposed integrations only.',
    authHeroTitle: 'Structured accountability for every pilgrim service report.',
    authHeroSubtitle:
      'SURA transforms multilingual pilgrim complaints into traceable operational cases—linking AI-assisted triage, sample service obligations, provider responses, and supervisor verification.',
    authCardTitle: 'Access SURA Workspaces',
    authCardHint: 'Sign in with Google to submit, manage, and persist live cases across Pilgrim, Operations, and Provider portals.',
    authRolePilgrim: 'Pilgrim Reporting',
    authRolePilgrimDesc: 'Natural-language & voice complaint intake with live tracking.',
    authRoleOps: 'Operations Command',
    authRoleOpsDesc: 'Case lifecycle, SLA oversight, escalation engine & analytics.',
    authRoleProvider: 'Provider Accountability',
    authRoleProviderDesc: 'Assigned queue, response documentation & evidence upload.',

    // Pilgrim Portal
    pilgrimHeroEyebrow: 'Pilgrim Service Reporting',
    pilgrimHeroTitle: 'Report a service issue in your own words.',
    pilgrimHeroSubtitle:
      'Submit in Arabic or English by typing or voice. SURA structures your report, identifies the relevant service team, and issues a traceable reference number.',
    loadDemoBtn: 'Load Arabic Hotel Demo',
    reportLabel: 'Describe the issue',
    reportPlaceholder: 'Example: Air conditioning stopped working in Room 412 in Ajyad, Makkah, and no alternative room was offered...',
    channelLabel: 'Intake channel',
    locationHintLabel: 'Hotel or zone (optional)',
    locationHintPlaceholder: 'e.g. Ajyad, Aziziyah, Central Area Madinah',
    contactNameLabel: 'Full name (stored privately)',
    contactPhoneLabel: 'Contact number (optional)',
    voiceRecordBtn: 'Record Voice Report',
    voiceStopBtn: 'Stop & Transcribe',
    voiceTranscribing: 'Transcribing audio...',
    analyzeBtn: 'Analyze with AI',
    analyzingBtn: 'Analyzing report...',
    submitCaseBtn: 'Submit & Open Case',
    submittingCaseBtn: 'Creating case...',
    aiPreviewTitle: 'AI Triage Assessment',
    aiAdvisoryTag: 'Advisory only · Requires human review',
    extractedFactsLabel: 'Extracted facts',
    suggestedProviderLabel: 'Suggested provider (sample record)',
    matchedObligationLabel: 'Matched obligation template (simulated)',
    duplicateAlertLabel: 'Possible overlapping case detected',
    noDuplicateLabel: 'No overlapping open case detected',
    myCasesTitle: 'Submitted Cases & Live Status',
    noCasesYet: 'No complaints submitted yet. Submit a report above or load the Arabic hotel demonstration scenario.',
    trackByRefPlaceholder: 'Search reference ID (e.g. SURA-2026-...)',
    samplePhotoAttach: 'Attach sample thermostat photo',
    fileAttachLabel: 'Attach supporting file',

    // Operations Command Center
    opsTitle: 'Operations Command Center',
    opsSubtitle: 'Traceable case lifecycle, SLA monitoring, configurable escalation policies, and operational intelligence.',
    seedSampleBtn: 'Load Sample Cases',
    seedingBtn: 'Loading samples...',
    kpiTotal: 'Total Reports',
    kpiActive: 'Active Cases',
    kpiResolved: 'Resolved',
    kpiOverdue: 'Overdue SLA',
    kpiCompliance: 'SLA Compliance',
    tabOverview: 'Overview & Analytics',
    tabCases: 'Case Queue',
    tabEscalations: 'Escalation Engine',
    tabIntegrations: 'Ecosystem Readiness',
    detectPatternsBtn: 'Analyze Recurring Patterns',
    detectingPatternsBtn: 'Scanning cases...',
    patternsTitle: 'AI-Assisted Pattern Analysis',
    patternsEmpty: 'Run pattern analysis to surface recurring operational clusters across current cases.',
    chartByCategory: 'Cases by Service Category',
    chartByArea: 'Cases by Geographical Area',
    chartTrend: 'Daily Intake & Resolution Trend',
    chartProviderPerf: 'Provider Resolution & SLA Summary',
    searchCasesPlaceholder: 'Search by case ID, title, area, or provider...',
    allCategories: 'All categories',
    allStatuses: 'All statuses',
    emptyQueue: 'No cases match the active filters.',
    disclaimerFooter: 'All provider directories, obligation clauses, escalation policies, and Nusuk / Tawakkalna / 1966 links in this workspace are simulated for demonstration.',

    // Case Drawer
    caseDetailTitle: 'Case Record',
    lifecycleTitle: 'Case Lifecycle',
    descriptionLabel: 'Original Complaint',
    providerRespTitle: 'Service Provider Response',
    noProviderRespYet: 'Awaiting provider response.',
    evidenceTitle: 'Evidence & Attachments',
    noEvidenceYet: 'No attachments recorded yet.',
    historyTitle: 'Activity & Audit History',
    verifyResolveBtn: 'Verify & Resolve Case',
    escalateBtn: 'Escalate Case',
    flagSlaBtn: 'Flag SLA Overdue',
    assignProviderBtn: 'Assign Provider',
    resolutionNoteLabel: 'Verification & resolution note',
    escalationReasonLabel: 'Escalation reason',
    submitActionBtn: 'Confirm',
    cancelBtn: 'Cancel',
    terminalResolvedNotice: 'This case is resolved and locked in the audit trail.',
    openInProviderBtn: 'Respond in Provider Portal',

    // Provider Portal
    providerTitle: 'Service Provider Portal',
    providerSubtitle: 'Review assigned cases, track SLA deadlines, submit corrective responses, and attach verification evidence.',
    selectProviderLabel: 'Active provider view',
    providerAssignedCount: 'Assigned Queue',
    providerPendingCount: 'Awaiting Response',
    providerOnTimeRate: 'SLA On-Time Rate',
    providerAvgResp: 'Avg Response Time',
    respondTitle: 'Submit Corrective Response',
    responsePlaceholder: 'Describe corrective action taken, technician dispatch time, room relocation, or resolution details...',
    evidenceCaptionPlaceholder: 'Evidence caption (e.g. Inspection photo after AC repair)',
    sendResponseBtn: 'Submit Response for Verification',
    submittingResponseBtn: 'Submitting...',
    attachSampleEvidenceBtn: 'Attach sample inspection photo',
    providerQueueEmpty: 'No cases are currently assigned to this provider.',
  },
  ar: {
    brandName: 'SURA',
    brandArabic: 'سُرى',
    navPilgrim: 'بوابة ضيف الرحمن',
    navOps: 'مركز العمليات',
    navProvider: 'بوابة مزودي الخدمة',
    navIntegrations: 'التكامل المقترح',
    signInGoogle: 'تسجيل الدخول عبر Google',
    signOut: 'تسجيل الخروج',
    simulatedNotice: 'بيئة عرض محاكاة — مزودو الخدمة والالتزامات التعاقدية والتكاملات الحكومية المقترحة لأغراض العرض فقط.',
    authHeroTitle: 'حوكمة ومساءلة واضحة لكل بلاغ في خدمات الحج والعمرة.',
    authHeroSubtitle:
      'تحوّل منصة سُرى البلاغات متعددة اللغات إلى حالات تشغيلية قابلة للتتبع، عبر تحليل استرشادي بالذكاء الاصطناعي، وربط بنماذج الالتزامات التشغيلية، وتوثيق استجابة المزود وتحقق المشرف.',
    authCardTitle: 'الدخول إلى مساحات عمل سُرى',
    authCardHint: 'سجّل الدخول بحساب Google لإرسال البلاغات وإدارتها عبر بوابات ضيف الرحمن والعمليات ومزود الخدمة.',
    authRolePilgrim: 'إبلاغ ضيف الرحمن',
    authRolePilgrimDesc: 'إرسال البلاغ باللغة الطبيعية أو بالصوت مع تتبع مباشر.',
    authRoleOps: 'قيادة العمليات',
    authRoleOpsDesc: 'إدارة دورة حياة الحالة، مؤشرات SLA، محرك التصعيد والتحليلات.',
    authRoleProvider: 'مساءلة مزود الخدمة',
    authRoleProviderDesc: 'مراجعة الحالات المسندة، توثيق المعالجة ورفع الأدلة.',

    // Pilgrim Portal
    pilgrimHeroEyebrow: 'تقديم بلاغ خدمة',
    pilgrimHeroTitle: 'أبلغ عن أي ملاحظة خدمية بلغتك.',
    pilgrimHeroSubtitle:
      'قدّم بلاغك بالعربية أو الإنجليزية كتابةً أو صوتاً. تقوم سُرى بتنظيم التفاصيل وتحديد الجهة المعنية وإصدار رقم مرجعي قابل للتتبع.',
    loadDemoBtn: 'تحميل مثال بلاغ فندقي بالعربية',
    reportLabel: 'وصف البلاغ',
    reportPlaceholder: 'مثال: التكييف في الغرفة رقم 412 بأجياد لا يعمل ولم يتم توفير غرفة بديلة...',
    channelLabel: 'قناة الاستقبال',
    locationHintLabel: 'اسم الفندق أو المنطقة (اختياري)',
    locationHintPlaceholder: 'مثال: أجياد، العزيزية، المنطقة المركزية بالمدينة',
    contactNameLabel: 'الاسم الكامل (يُحفظ بخصوصية)',
    contactPhoneLabel: 'رقم التواصل (اختياري)',
    voiceRecordBtn: 'تسجيل بلاغ صوتي',
    voiceStopBtn: 'إيقاف وتحويل لنص',
    voiceTranscribing: 'جاري تحويل الصوت إلى نص...',
    analyzeBtn: 'تحليل بالذكاء الاصطناعي',
    analyzingBtn: 'جاري تحليل البلاغ...',
    submitCaseBtn: 'اعتماد وإصدار رقم الحالة',
    submittingCaseBtn: 'جاري إنشاء الحالة...',
    aiPreviewTitle: 'نتيجة التحليل الاسترشادي',
    aiAdvisoryTag: 'استرشادي فقط · يتطلب مراجعة بشرية',
    extractedFactsLabel: 'الحقائق المستخلصة',
    suggestedProviderLabel: 'مزود الخدمة المقترح (سجل تجريبي)',
    matchedObligationLabel: 'نموذج الالتزام المرتبط (محاكاة)',
    duplicateAlertLabel: 'تم رصد احتمال وجود بلاغ مشابه',
    noDuplicateLabel: 'لا يوجد بلاغ مفتوح مطابق',
    myCasesTitle: 'البلاغات المقدّمة وحالتها',
    noCasesYet: 'لا توجد بلاغات بعد. يمكنك تقديم بلاغ جديد أو تحميل المثال الفندقي العربي أعلاه.',
    trackByRefPlaceholder: 'ابحث برقم المرجع (مثل SURA-2026-...)',
    samplePhotoAttach: 'إرفاق صورة تجريبية لجهاز التكييف',
    fileAttachLabel: 'إرفاق ملف داعم',

    // Operations Command Center
    opsTitle: 'مركز قيادة العمليات',
    opsSubtitle: 'متابعة دورة حياة الحالات، الالتزام بمستويات الخدمة، سياسات التصعيد القابلة للتهيئة، والذكاء التشغيلي.',
    seedSampleBtn: 'تحميل حالات تجريبية',
    seedingBtn: 'جاري تحميل البيانات...',
    kpiTotal: 'إجمالي البلاغات',
    kpiActive: 'الحالات النشطة',
    kpiResolved: 'تم الإغلاق',
    kpiOverdue: 'تجاوز SLA',
    kpiCompliance: 'نسبة الالتزام بـ SLA',
    tabOverview: 'نظرة عامة وتحليلات',
    tabCases: 'سجل الحالات',
    tabEscalations: 'محرك التصعيد',
    tabIntegrations: 'جاهزية التكامل',
    detectPatternsBtn: 'تحليل الأنماط المتكررة',
    detectingPatternsBtn: 'جاري فحص الحالات...',
    patternsTitle: 'تحليل الأنماط التشغيلية بالذكاء الاصطناعي',
    patternsEmpty: 'اضغط على تحليل الأنماط لاكتشاف البؤر المتكررة عبر الحالات الحالية.',
    chartByCategory: 'البلاغات حسب فئة الخدمة',
    chartByArea: 'البلاغات حسب المنطقة الجغرافية',
    chartTrend: 'اتجاه الاستقبال والإغلاق اليومي',
    chartProviderPerf: 'أداء مزودي الخدمة والالتزام بالمهلة',
    searchCasesPlaceholder: 'بحث بالرقم المرجعي، العنوان، المنطقة أو المزود...',
    allCategories: 'كل الفئات',
    allStatuses: 'كل الحالات',
    emptyQueue: 'لا توجد حالات مطابقة لمعايير البحث.',
    disclaimerFooter: 'جميع سجلات المزودين وبنود الالتزام وسياسات التصعيد والربط مع نسك وتوكلنا و1966 معروضة لأغراض المحاكاة والعرض فقط.',

    // Case Drawer
    caseDetailTitle: 'ملف الحالة',
    lifecycleTitle: 'مراحل الحالة',
    descriptionLabel: 'نص البلاغ الأصلي',
    providerRespTitle: 'استجابة مزود الخدمة',
    noProviderRespYet: 'بانتظار رد مزود الخدمة.',
    evidenceTitle: 'الأدلة والمرفقات',
    noEvidenceYet: 'لا توجد مرفقات مسجلة بعد.',
    historyTitle: 'سجل النشاط والتدقيق',
    verifyResolveBtn: 'التحقق وإغلاق الحالة',
    escalateBtn: 'تصعيد الحالة',
    flagSlaBtn: 'رصد تأخير SLA',
    assignProviderBtn: 'إسناد لمزود خدمة',
    resolutionNoteLabel: 'ملاحظة التحقق والإغلاق',
    escalationReasonLabel: 'سبب التصعيد التشغيلي',
    submitActionBtn: 'تأكيد الإجراء',
    cancelBtn: 'إلغاء',
    terminalResolvedNotice: 'تم إغلاق هذه الحالة وحفظها في سجل التدقيق.',
    openInProviderBtn: 'الرد عبر بوابة المزود',

    // Provider Portal
    providerTitle: 'بوابة مزودي الخدمة',
    providerSubtitle: 'استعراض الحالات المسندة، متابعة المهل الزمنية، تقديم الردود التصحيحية ورفع أدلة الإنجاز.',
    selectProviderLabel: 'عرض مزود الخدمة',
    providerAssignedCount: 'الحالات المسندة',
    providerPendingCount: 'بانتظار الاستجابة',
    providerOnTimeRate: 'الالتزام بالمهلة',
    providerAvgResp: 'متوسط زمن الرد',
    respondTitle: 'تقديم الاستجابة التصحيحية',
    responsePlaceholder: 'اذكر الإجراء التصحيحي المتخذ، وقت وصول الفني، توفير غرفة بديلة، أو تفاصيل المعالجة...',
    evidenceCaptionPlaceholder: 'وصف الدليل (مثال: صورة فحص بعد صيانة التكييف)',
    sendResponseBtn: 'إرسال الاستجابة للتحقق',
    submittingResponseBtn: 'جاري الإرسال...',
    attachSampleEvidenceBtn: 'إرفاق صورة الفحص التجريبية',
    providerQueueEmpty: 'لا توجد حالات مسندة لهذا المزود حالياً.',
  },
} as const;

export function getText(lang: Language) {
  return UI_TEXT[lang];
}

export function formatTimeRemaining(deadlineMs: number, lang: Language): {
  label: string;
  isOverdue: boolean;
  isWarning: boolean;
} {
  const diffMs = deadlineMs - Date.now();
  const absMins = Math.round(Math.abs(diffMs) / 60000);
  const hours = Math.floor(absMins / 60);
  const mins = absMins % 60;

  if (diffMs < 0) {
    return {
      label:
        lang === 'ar'
          ? `متأخر ${hours}س ${mins}د`
          : `${hours}h ${mins}m overdue`,
      isOverdue: true,
      isWarning: false,
    };
  }
  const isWarning = diffMs <= 2 * 60 * 60 * 1000;
  return {
    label:
      lang === 'ar'
        ? `متبقي ${hours}س ${mins}د`
        : `${hours}h ${mins}m left`,
    isOverdue: false,
    isWarning,
  };
}
