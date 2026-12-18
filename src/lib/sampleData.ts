import type {
  EscalationPolicy,
  OperationalCase,
  ProposedIntegration,
  ServiceObligation,
  ServiceProvider,
} from '@/src/types/sura';

export const SAMPLE_HOTEL_COMPLAINT_AR =
  'وصلنا إلى الفندق في حي أجياد بمكة المكرمة الساعة الثالثة عصراً بعد رحلة العمرة، ولكن التكييف في الغرفة رقم 412 لا يعمل إطلاقاً ودرجة الحرارة مرتفعة جداً، كما أن موظف الاستقبال لم يوفر غرفة بديلة رغم وجود كبار سن معنا. نرجو المعالجة العاجلة.';

export const SAMPLE_HOTEL_EVIDENCE_IMAGE =
  '/src/assets/images/evidence_hotel_ac_1797609352853.jpg';
export const HERO_ARCHITECTURE_IMAGE =
  '/src/assets/images/hero_makkah_architecture_1797609353763.jpg';
export const HARAM_DAWN_HERO_IMAGE =
  '/src/assets/images/sura_haram_dawn_1797620953040.jpg';
export const AVATAR_SUPERVISOR_IMAGE =
  '/src/assets/images/avatar_supervisor_1797609352960.jpg';
export const AVATAR_PROVIDER_IMAGE =
  '/src/assets/images/avatar_provider_1797609353550.jpg';

const CREATED_TS = '2026-12-18T08:00:00.000Z';

export const SIMULATED_PROVIDERS: ServiceProvider[] = [
  {
    id: 'prov_safwa_hospitality',
    nameAr: 'مجموعة الصفوة للضيافة (عينة)',
    nameEn: 'Al-Safwa Hospitality Group (Sample)',
    category: 'accommodation',
    primaryArea: 'Ajyad, Makkah',
    contactDeskLabel: 'Duty Manager Desk',
    licenseCodeLabel: 'SIM-HSP-104',
    isSimulated: true,
    active: true,
    createdAt: CREATED_TS,
  },
  {
    id: 'prov_rawdah_transport',
    nameAr: 'شركة الروضة للنقل الترددي (عينة)',
    nameEn: 'Rawdah Shuttle Transport (Sample)',
    category: 'transport',
    primaryArea: 'Aziziyah, Makkah',
    contactDeskLabel: 'Fleet Dispatch Desk',
    licenseCodeLabel: 'SIM-TRN-208',
    isSimulated: true,
    active: true,
    createdAt: CREATED_TS,
  },
  {
    id: 'prov_zamzam_catering',
    nameAr: 'تموين زمزم للإعاشة (عينة)',
    nameEn: 'Zamzam Catering Services (Sample)',
    category: 'catering',
    primaryArea: 'Mina / Aziziyah',
    contactDeskLabel: 'Quality & Hygiene Unit',
    licenseCodeLabel: 'SIM-CTR-312',
    isSimulated: true,
    active: true,
    createdAt: CREATED_TS,
  },
  {
    id: 'prov_haramain_guidance',
    nameAr: 'مكتب الإرشاد الميداني (عينة)',
    nameEn: 'Haramain Field Guidance (Sample)',
    category: 'guidance',
    primaryArea: 'Central Area, Madinah',
    contactDeskLabel: 'Multilingual Help Desk',
    licenseCodeLabel: 'SIM-GDE-415',
    isSimulated: true,
    active: true,
    createdAt: CREATED_TS,
  },
  {
    id: 'prov_makkah_sanitation',
    nameAr: 'شركة إعمار للنظافة (عينة)',
    nameEn: 'Emaar Sanitation Operations (Sample)',
    category: 'sanitation',
    primaryArea: 'Al-Misfalah, Makkah',
    contactDeskLabel: 'Rapid Sanitation Team',
    licenseCodeLabel: 'SIM-SAN-509',
    isSimulated: true,
    active: true,
    createdAt: CREATED_TS,
  },
];

export const SIMULATED_OBLIGATIONS: ServiceObligation[] = [
  {
    id: 'obl_acc_cooling',
    code: 'SIM-SLA-ACC-01',
    category: 'accommodation',
    titleAr: 'إصلاح التكييف أو توفير غرفة بديلة',
    titleEn: 'Cooling Restoration or Room Reallocation',
    clauseSummaryAr:
      'نموذج تشغيلي تجريبي: فحص عطل التكييف خلال ساعتين وتوفير غرفة بديلة مكافئة خلال 4 ساعات عند تأثر كبار السن.',
    clauseSummaryEn:
      'Simulated SLA template: inspect room cooling failure within 2h and offer an equivalent alternative room within 4h when elderly guests are affected.',
    slaHours: 4,
    severityDefault: 'high',
    isSimulated: true,
    createdAt: CREATED_TS,
  },
  {
    id: 'obl_trn_shuttle',
    code: 'SIM-SLA-TRN-02',
    category: 'transport',
    titleAr: 'إرسال حافلة ترددية بديلة',
    titleEn: 'Replacement Shuttle Dispatch',
    clauseSummaryAr:
      'نموذج تشغيلي تجريبي: إرسال حافلة بديلة خلال ساعتين عند تأخر الرحلة المجدولة أو تعطلها.',
    clauseSummaryEn:
      'Simulated SLA template: dispatch a replacement shuttle within 2h after breakdown or major scheduled route delay.',
    slaHours: 2,
    severityDefault: 'high',
    isSimulated: true,
    createdAt: CREATED_TS,
  },
  {
    id: 'obl_ctr_quality',
    code: 'SIM-SLA-CTR-03',
    category: 'catering',
    titleAr: 'جودة واستبدال الوجبات',
    titleEn: 'Meal Quality Verification & Replacement',
    clauseSummaryAr:
      'نموذج تشغيلي تجريبي: فحص البلاغ واستبدال الوجبات المتأثرة خلال 3 ساعات.',
    clauseSummaryEn:
      'Simulated SLA template: verify meal condition and deliver replacements within 3h.',
    slaHours: 3,
    severityDefault: 'high',
    isSimulated: true,
    createdAt: CREATED_TS,
  },
  {
    id: 'obl_san_zone',
    code: 'SIM-SLA-SAN-04',
    category: 'sanitation',
    titleAr: 'معالجة ملاحظات النظافة العامة',
    titleEn: 'Sanitation & Waste Clearance',
    clauseSummaryAr:
      'نموذج تشغيلي تجريبي: معالجة تكدس النفايات أو المرافق المشتركة خلال 6 ساعات.',
    clauseSummaryEn:
      'Simulated SLA template: dispatch sanitation team to clear waste or shared facility issues within 6h.',
    slaHours: 6,
    severityDefault: 'medium',
    isSimulated: true,
    createdAt: CREATED_TS,
  },
  {
    id: 'obl_gde_assist',
    code: 'SIM-SLA-GDE-05',
    category: 'guidance',
    titleAr: 'المساندة الإرشادية متعددة اللغات',
    titleEn: 'Multilingual Field Guidance',
    clauseSummaryAr:
      'نموذج تشغيلي تجريبي: توجيه الضيف بلغة مفهومة لنقطة الخدمة الصحيحة خلال 4 ساعات.',
    clauseSummaryEn:
      'Simulated SLA template: connect pilgrim with multilingual guidance staff within 4h.',
    slaHours: 4,
    severityDefault: 'medium',
    isSimulated: true,
    createdAt: CREATED_TS,
  },
];

export const SIMULATED_ESCALATION_POLICIES: EscalationPolicy[] = [
  {
    id: 'esc_critical',
    nameAr: 'تصعيد الحالات الحرجة',
    nameEn: 'Critical Escalation Policy',
    urgency: 'critical',
    warnAtPercent: 50,
    level1AfterHoursOverdue: 0.5,
    level2AfterHoursOverdue: 1,
    actionLabelEn: 'Notify shift supervisor immediately and record delay for review.',
    actionLabelAr: 'إشعار مشرف المناوبة فوراً وتوثيق التأخير للمراجعة.',
    isSimulated: true,
    updatedAt: CREATED_TS,
  },
  {
    id: 'esc_high',
    nameAr: 'تصعيد الحالات العاجلة',
    nameEn: 'High Priority Escalation Policy',
    urgency: 'high',
    warnAtPercent: 75,
    level1AfterHoursOverdue: 1,
    level2AfterHoursOverdue: 3,
    actionLabelEn: 'Flag SLA overdue to operator and request written provider update.',
    actionLabelAr: 'وسم تجاوز المهلة لدى المشغل وطلب تحديث خطي من المزود.',
    isSimulated: true,
    updatedAt: CREATED_TS,
  },
  {
    id: 'esc_medium',
    nameAr: 'تصعيد الحالات المتوسطة',
    nameEn: 'Medium Priority Escalation Policy',
    urgency: 'medium',
    warnAtPercent: 80,
    level1AfterHoursOverdue: 4,
    level2AfterHoursOverdue: 12,
    actionLabelEn: 'Include in daily operations check and send reminder to provider desk.',
    actionLabelAr: 'إدراج في المراجعة اليومية وإرسال تذكير لمكتب المزود.',
    isSimulated: true,
    updatedAt: CREATED_TS,
  },
  {
    id: 'esc_low',
    nameAr: 'تصعيد الحالات المنخفضة',
    nameEn: 'Low Priority Escalation Policy',
    urgency: 'low',
    warnAtPercent: 85,
    level1AfterHoursOverdue: 12,
    level2AfterHoursOverdue: 24,
    actionLabelEn: 'Log in weekly operations trend report if unresolved.',
    actionLabelAr: 'توثيق في تقرير الاتجاهات الأسبوعي عند استمرار التأخير.',
    isSimulated: true,
    updatedAt: CREATED_TS,
  },
];

export const PROPOSED_INTEGRATIONS: ProposedIntegration[] = [
  {
    id: 'int_nusuk',
    nameEn: 'Nusuk (نسك)',
    nameAr: 'نسك (Nusuk)',
    channelType: 'Mobile & Portal Intake',
    descriptionEn: 'Proposed connector for ingesting pilgrim service complaints and displaying live case milestones.',
    descriptionAr: 'ربط مقترح لاستقبال بلاغات المستفيدين وعرض مراحل المعالجة مباشرة.',
    statusEn: 'Proposed · Simulated only',
    statusAr: 'مقترح · محاكاة فقط',
  },
  {
    id: 'int_tawakkalna',
    nameEn: 'Tawakkalna (توكلنا)',
    nameAr: 'توكلنا (Tawakkalna)',
    channelType: 'Identity & Status Alerts',
    descriptionEn: 'Proposed handoff for verified identity and timely status alerts without duplicating personal records.',
    descriptionAr: 'تكامل مقترح للتحقق من الهوية وإرسال إشعارات الحالة دون تكرار البيانات.',
    statusEn: 'Proposed · Simulated only',
    statusAr: 'مقترح · محاكاة فقط',
  },
  {
    id: 'int_1966',
    nameEn: 'Unified Channel 1966',
    nameAr: 'قناة البلاغات 1966',
    channelType: 'Voice & Contact Center',
    descriptionEn: 'Proposed routing bridge converting transcribed phone reports into unified SURA operational cases.',
    descriptionAr: 'مسار مقترح لتحويل البلاغات الصوتية والهاتفية إلى حالات تشغيلية موحدة.',
    statusEn: 'Proposed · Simulated only',
    statusAr: 'مقترح · محاكاة فقط',
  },
];

export function buildSeedCases(reporterUid: string): OperationalCase[] {
  const now = Date.now();
  const h = 3600 * 1000;
  const iso = (ms: number) => new Date(ms).toISOString();

  return [
    {
      id: 'seed_case_101',
      caseRef: 'SURA-2026-1041',
      reporterUid,
      titleAr: 'تأخر الحافلة الترددية عن المسار الصباحي في العزيزية',
      titleEn: 'Delayed Morning Shuttle in Aziziyah',
      description:
        'Scheduled shuttle from Aziziyah Block 4 did not arrive for 55 minutes during peak morning prayers, leaving over 30 pilgrims waiting.',
      sourceLanguage: 'en',
      intakeChannel: 'simulated_nusuk',
      category: 'transport',
      subCategory: 'Schedule Delay',
      area: 'Aziziyah, Makkah',
      locationDetail: 'Pickup Station B4',
      urgency: 'high',
      status: 'escalated',
      providerId: 'prov_rawdah_transport',
      providerNameAr: 'شركة الروضة للنقل الترددي (عينة)',
      providerNameEn: 'Rawdah Shuttle Transport (Sample)',
      obligationId: 'obl_trn_shuttle',
      obligationCode: 'SIM-SLA-TRN-02',
      slaHours: 2,
      slaDeadlineMs: now - 1.5 * h,
      assignedOperatorLabel: 'Operations Desk A',
      aiSummaryAr: 'تأخر حافلة ترددية في العزيزية لمدة 55 دقيقة وتكدس الركاب.',
      aiSummaryEn: 'Morning shuttle delayed 55 min at Aziziyah Pickup B4 affecting 30+ pilgrims.',
      priorityRationale: 'Overdue beyond 2h sample SLA with peak crowd impact.',
      escalationLevel: 1,
      escalationReason: 'SLA threshold exceeded by 1h 30m without dispatch confirmation.',
      isSimulated: true,
      isDemoSandbox: true,
      createdAt: iso(now - 3.5 * h),
      updatedAt: iso(now - 0.5 * h),
    },
    {
      id: 'seed_case_102',
      caseRef: 'SURA-2026-1042',
      reporterUid,
      titleAr: 'ملاحظة على حرارة وتغليف وجبات الغداء بمجموعة الحملة',
      titleEn: 'Lukewarm Catering Meals at Residence',
      description:
        'تم استلام وجبات الغداء بدرجة حرارة غير مناسبة مع تمزق جزئي في تغليف 12 وجبة داخل السكن.',
      sourceLanguage: 'ar',
      intakeChannel: 'simulated_1966',
      category: 'catering',
      subCategory: 'Food Quality',
      area: 'Mina / Aziziyah',
      locationDetail: 'Dining Hall Floor 2',
      urgency: 'high',
      status: 'verification',
      providerId: 'prov_zamzam_catering',
      providerNameAr: 'تموين زمزم للإعاشة (عينة)',
      providerNameEn: 'Zamzam Catering Services (Sample)',
      obligationId: 'obl_ctr_quality',
      obligationCode: 'SIM-SLA-CTR-03',
      slaHours: 3,
      slaDeadlineMs: now + 1.2 * h,
      assignedOperatorLabel: 'Quality Assurance Desk',
      aiSummaryAr: 'وجبات غداء غير مطابقة للحرارة المطلوبة مع خلل في التغليف.',
      aiSummaryEn: '12 lunch meals delivered lukewarm with damaged packaging.',
      priorityRationale: 'Food quality sensitivity warrants rapid replacement within 3h.',
      providerResponseText:
        'Quality unit inspected the batch and delivered 15 fresh replacement meals with updated thermal logs.',
      providerRespondedAtMs: now - 0.4 * h,
      escalationLevel: 0,
      isSimulated: true,
      isDemoSandbox: true,
      createdAt: iso(now - 2.0 * h),
      updatedAt: iso(now - 0.4 * h),
    },
    {
      id: 'seed_case_103',
      caseRef: 'SURA-2026-1043',
      reporterUid,
      titleAr: 'طلب إرشاد بلغة الأردو لمجموعة عائلات بالمنطقة المركزية',
      titleEn: 'Multilingual Guidance Request in Madinah',
      description:
        'Elderly family group requested Urdu-speaking guidance staff near Gate 18 to reach their return shuttle point.',
      sourceLanguage: 'en',
      intakeChannel: 'simulated_tawakkalna',
      category: 'guidance',
      subCategory: 'Wayfinding',
      area: 'Central Area, Madinah',
      locationDetail: 'North Courtyard Gate 18',
      urgency: 'medium',
      status: 'resolved',
      providerId: 'prov_haramain_guidance',
      providerNameAr: 'مكتب الإرشاد الميداني (عينة)',
      providerNameEn: 'Haramain Field Guidance (Sample)',
      obligationId: 'obl_gde_assist',
      obligationCode: 'SIM-SLA-GDE-05',
      slaHours: 4,
      slaDeadlineMs: now + 1 * h,
      assignedOperatorLabel: 'Madinah Sector Ops',
      aiSummaryAr: 'طلب مرافق إرشادي يتحدث الأردو لمجموعة عائلات.',
      aiSummaryEn: 'Elderly group requested Urdu guidance near Gate 18.',
      priorityRationale: 'Standard mobility and language support priority.',
      providerResponseText: 'Field guide assigned within 22 minutes and escorted group to Shuttle Bay C.',
      providerRespondedAtMs: now - 2.2 * h,
      resolutionSummary: 'Verified with group leader; family reached hotel safely.',
      resolvedAtMs: now - 1.8 * h,
      escalationLevel: 0,
      isSimulated: true,
      isDemoSandbox: true,
      createdAt: iso(now - 3.0 * h),
      updatedAt: iso(now - 1.8 * h),
    },
    {
      id: 'seed_case_104',
      caseRef: 'SURA-2026-1044',
      reporterUid,
      titleAr: 'تراكم نفايات في الممر الخارجي بالسكن في المسفلة',
      titleEn: 'Waste Accumulation Outside Building 7',
      description:
        'Waste bins near the main entrance of Building 7 have overflowed since early morning near the pedestrian exit.',
      sourceLanguage: 'en',
      intakeChannel: 'web_text',
      category: 'sanitation',
      subCategory: 'Waste Collection',
      area: 'Al-Misfalah, Makkah',
      locationDetail: 'Building 7 Courtyard',
      urgency: 'medium',
      status: 'assigned',
      providerId: 'prov_makkah_sanitation',
      providerNameAr: 'شركة إعمار للنظافة (عينة)',
      providerNameEn: 'Emaar Sanitation Operations (Sample)',
      obligationId: 'obl_san_zone',
      obligationCode: 'SIM-SLA-SAN-04',
      slaHours: 6,
      slaDeadlineMs: now + 3.8 * h,
      assignedOperatorLabel: 'Operations Desk B',
      aiSummaryAr: 'امتلاء حاويات النفايات أمام مدخل المبنى 7 في المسفلة.',
      aiSummaryEn: 'Overflowing bins near Building 7 entrance.',
      priorityRationale: 'Hygiene discomfort within 6h sample SLA.',
      escalationLevel: 0,
      isSimulated: true,
      isDemoSandbox: true,
      createdAt: iso(now - 2.2 * h),
      updatedAt: iso(now - 1.9 * h),
    },
    {
      id: 'seed_case_105',
      caseRef: 'SURA-2026-1045',
      reporterUid,
      titleAr: 'ضعف تبريد ممر المصاعد بالدور السابع في أجياد',
      titleEn: 'Weak Cooling in 7th Floor Elevator Lobby',
      description:
        'انخفاض ملحوظ في تبريد ممر المصاعد بالدور السابع في الفندق بحي أجياد منذ مساء أمس.',
      sourceLanguage: 'ar',
      intakeChannel: 'web_text',
      category: 'accommodation',
      subCategory: 'HVAC Cooling',
      area: 'Ajyad, Makkah',
      locationDetail: 'Floor 7 Elevator Lobby',
      urgency: 'medium',
      status: 'resolved',
      providerId: 'prov_safwa_hospitality',
      providerNameAr: 'مجموعة الصفوة للضيافة (عينة)',
      providerNameEn: 'Al-Safwa Hospitality Group (Sample)',
      obligationId: 'obl_acc_cooling',
      obligationCode: 'SIM-SLA-ACC-01',
      slaHours: 4,
      slaDeadlineMs: now - 16 * h,
      assignedOperatorLabel: 'Operations Desk A',
      aiSummaryAr: 'ضعف تبريد ممر المصاعد بالدور السابع في أجياد.',
      aiSummaryEn: 'Reduced HVAC cooling in Ajyad hotel 7th floor lobby.',
      priorityRationale: 'Shared corridor comfort issue with no acute guest risk.',
      providerResponseText: 'Replaced blocked fan filter and balanced hallway vent damper; temperature returned to 22C.',
      providerRespondedAtMs: now - 18.2 * h,
      resolutionSummary: 'Operator verified temperature log and closed ticket on time.',
      resolvedAtMs: now - 17.5 * h,
      escalationLevel: 0,
      isSimulated: true,
      isDemoSandbox: true,
      createdAt: iso(now - 20 * h),
      updatedAt: iso(now - 17.5 * h),
    },
    {
      id: 'seed_case_106',
      caseRef: 'SURA-2026-1046',
      reporterUid,
      titleAr: 'ازدحام نقطة صعود الحافلات المسائية في أجياد',
      titleEn: 'Evening Shuttle Boarding Congestion in Ajyad',
      description:
        'Queue barriers were misplaced near the Ajyad shuttle stop creating confusion for families boarding after Maghrib.',
      sourceLanguage: 'en',
      intakeChannel: 'voice',
      category: 'transport',
      subCategory: 'Crowd Boarding',
      area: 'Ajyad, Makkah',
      locationDetail: 'South Bus Bay 2',
      urgency: 'high',
      status: 'assigned',
      providerId: 'prov_rawdah_transport',
      providerNameAr: 'شركة الروضة للنقل الترددي (عينة)',
      providerNameEn: 'Rawdah Shuttle Transport (Sample)',
      obligationId: 'obl_trn_shuttle',
      obligationCode: 'SIM-SLA-TRN-02',
      slaHours: 2,
      slaDeadlineMs: now + 0.9 * h,
      assignedOperatorLabel: 'Field Flow Desk',
      aiSummaryAr: 'سوء تنظيم حواجز الانتظار في محطة أجياد الجنوبية.',
      aiSummaryEn: 'Misplaced barriers at Ajyad South Bus Bay 2 slowing boarding.',
      priorityRationale: 'High priority due to evening crowd flow near transit point.',
      escalationLevel: 0,
      isSimulated: true,
      isDemoSandbox: true,
      createdAt: iso(now - 1.1 * h),
      updatedAt: iso(now - 0.9 * h),
    },
  ];
}

export interface ProviderRiskRow {
  providerKey: string;
  providerNameEn: string;
  providerNameAr: string;
  area: string;
  totalReports: number;
  weightedScore: number;
  overdueCount: number;
  escalatedCount: number;
}

const RISK_STATUS_WEIGHTS: Record<OperationalCase['status'], number> = {
  escalated: 1,
  verification: 0.75,
  assigned: 0.5,
  classified: 0.5,
  received: 0.5,
  ai_analyzed: 0.5,
  provider_response: 0.5,
  resolved: 0.25,
};

export function computeProviderRiskIndex(cases: OperationalCase[]): ProviderRiskRow[] {
  const now = Date.now();
  const map = new Map<string, ProviderRiskRow>();

  for (const c of cases) {
    const key = c.providerId || c.providerNameEn || 'unassigned';
    const existing = map.get(key) || {
      providerKey: key,
      providerNameEn: c.providerNameEn || 'Unassigned Provider',
      providerNameAr: c.providerNameAr || 'مزود غير مسند',
      area: c.area,
      totalReports: 0,
      weightedScore: 0,
      overdueCount: 0,
      escalatedCount: 0,
    };

    const weight = RISK_STATUS_WEIGHTS[c.status] ?? 0.5;
    existing.totalReports += 1;
    existing.weightedScore = Number((existing.weightedScore + weight).toFixed(2));
    if (c.status !== 'resolved' && c.slaDeadlineMs < now) {
      existing.overdueCount += 1;
    }
    if (c.status === 'escalated') {
      existing.escalatedCount += 1;
    }

    map.set(key, existing);
  }

  return Array.from(map.values()).sort((a, b) => b.weightedScore - a.weightedScore);
}
