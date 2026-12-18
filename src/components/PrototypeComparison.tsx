import { ArrowRight, CheckCircle2, KeyRound, Layers, ShieldCheck, UserCheck } from 'lucide-react';
import type { Language } from '@/src/types/sura';

interface PrototypeComparisonProps {
  lang: Language;
  onOpenModel1: (host: 'nusuk' | 'tawakkalna') => void;
  onOpenModel2: (accountId?: string) => void;
}

const COMPARISON_ROWS = [
  {
    dimensionEn: 'User Experience',
    dimensionAr: 'تجربة المستخدم',
    m1En: 'Feels like a native service tile inside an existing portal (Nusuk / Tawakkalna style) preserving host branding and navigation.',
    m1Ar: 'تظهر كخدمة أصلية داخل البوابة المضيفة (مستوحاة من نسك وتوكلنا) مع الحفاظ على هوية وتنقل التطبيق المضيف.',
    m2En: 'Zero-friction direct entry: no menus or role selectors. Users land immediately in the exact workspace authorized for their identity.',
    m2Ar: 'دخول مباشر دون خطوات إضافية أو اختيار دور يدوياً؛ يظهر فوراً نطاق العمل المطابق لهوية المستخدم.',
  },
  {
    dimensionEn: 'Authentication Flow',
    dimensionAr: 'مسار المصادقة',
    m1En: 'User authenticates inside host application, then selects service track (Individuals vs. Business) to launch embedded SURA.',
    m1Ar: 'يسجل المستخدم دخوله عبر التطبيق المضيف ثم يختار مسار الخدمة (أفراد / أعمال) لفتح سُرى.',
    m2En: 'Host SSO issues a signed identity token (HMAC-SHA256 / OIDC in production) verified server-side on every API request.',
    m2Ar: 'يصدر النظام المضيف رمز هوية موقّعاً يتم التحقق منه على الخادم في كل طلب API.',
  },
  {
    dimensionEn: 'Role Detection',
    dimensionAr: 'تحديد الدور',
    m1En: 'Explicit portal track segmentation (Pilgrim vs. Operator) paired with session checks for privileged actions.',
    m1Ar: 'فصل واضح بين مسار ضيف الرحمن ومسار المشغّل، مقترن بالتحقق من الجلسة للعمليات التشغيلية.',
    m2En: 'Fully automated from verified identity claims and permissions (5 roles: Pilgrim, Operator, Provider Rep, Supervisor, Admin).',
    m2Ar: 'تحديد آلي كامل بناءً على سمات الهوية والصلاحيات الموثقة لخمسة أدوار مستقلة.',
  },
  {
    dimensionEn: 'Service Accessibility',
    dimensionAr: 'إمكانية الوصول للخدمة',
    m1En: 'High discoverability through familiar services catalogs and category search bars where pilgrims already look.',
    m1Ar: 'سهولة اكتشاف عالية عبر أدلة الخدمات وشريط البحث المألوف للمستفيدين.',
    m2En: 'Instant context-aware activation — especially ideal for field staff, providers, and supervisors opening work queues daily.',
    m2Ar: 'وصول فوري موجه بالسياق، مثالي للمشغلين وممثلي المزودين والمشرفين في العمل اليومي.',
  },
  {
    dimensionEn: 'Operator Workflow',
    dimensionAr: 'سير عمل المشغّل',
    m1En: 'Separate embedded Operator console launched from the Business track; shares cases with pilgrim reporting.',
    m1Ar: 'لوحة مشغّل منفصلة داخل مسار الأعمال مرتبطة بنفس قاعدة الحالات.',
    m2En: 'Strict single-role workspaces: providers only see their scoped cases, supervisors oversee analytics, admins inspect audit logs.',
    m2Ar: 'بيئة عمل صارمة لكل دور: المزود يرى حالاته فقط، المشرف يرى التحليلات، ومدير النظام يرى سجل التدقيق.',
  },
  {
    dimensionEn: 'Scalability',
    dimensionAr: 'قابلية التوسع',
    m1En: 'Simple drop-in expansion across multiple host portals via embedded service modules sharing one backend.',
    m1Ar: 'توسع سريع كوحدة مدمجة داخل عدة منصات مضيفة تشترك في نفس الخادم.',
    m2En: 'Scales cleanly to enterprise ecosystems with hundreds of providers, regional teams, and fine-grained permission policies.',
    m2Ar: 'قابلية توسع مؤسسية عالية لمئات مزودي الخدمة والفرق الإقليمية بسياسات صلاحيات دقيقة.',
  },
  {
    dimensionEn: 'Integration Requirements',
    dimensionAr: 'متطلبات التكامل',
    m1En: 'UI host placement, breadcrumb handoff, and shared case API endpoints. Faster initial pilot deployment.',
    m1Ar: 'دمج بصري للواجهة وربط مسار التصفح مع نقاط API للحالات. أسرع في الإطلاق التجريبي.',
    m2En: 'Requires SSO/OIDC identity federation, signed role claims, provider scoping attributes, and centralized RBAC mapping.',
    m2Ar: 'يتطلب اتحاد هوية (SSO/OIDC)، رموز صلاحيات موقعة، وربط معرفات مزودي الخدمة بالنظام.',
  },
  {
    dimensionEn: 'Security Considerations',
    dimensionAr: 'اعتبارات الأمان',
    m1En: 'Must prevent unauthorized users from invoking Operator routes even if Business navigation links are visible.',
    m1Ar: 'يجب منع غير المصرح لهم من الوصول لمسارات المشغّل حتى لو ظهرت روابط مسار الأعمال.',
    m2En: 'Strongest least-privilege posture: server-side token verification, provider tenant isolation, 403 enforcement, and immutable audit logs.',
    m2Ar: 'أعلى مستوى من الأمان وفق مبدأ أقل صلاحية: تحقق خادمي، عزل بيانات المزودين، وسجل تدقيق شامل.',
  },
];

export function PrototypeComparison({
  lang,
  onOpenModel1,
  onOpenModel2,
}: PrototypeComparisonProps) {
  const isRtl = lang === 'ar';

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#E0DAD0]">
        <p className="text-xs font-medium text-[#0F766E]">
          {isRtl ? 'المقارنة المعمارية بين النموذجين' : 'Architecture & Integration Evaluation'}
        </p>
        <h1 className="text-2xl md:text-3xl font-semibold text-[#0B1F3A] tracking-tight mt-1">
          {isRtl
            ? 'مقارنة نموذجي دمج منصة سُرى'
            : 'Model 1 vs. Model 2 Integration Comparison'}
        </h1>
        <p className="text-sm text-[#475569] mt-2 max-w-3xl leading-relaxed">
          {isRtl
            ? 'يعمل النموذجان على نفس هوية سُرى ومحرك الذكاء الاصطناعي وقاعدة بيانات الحالات المشتركة، مع بقاء كل نموذج مستقلاً لتقييم الأثر التشغيلي والأمني.'
            : 'Both prototypes share SURA’s business logic, Gemini AI engine, and live Firestore case database, while remaining independently demonstrable for architecture evaluation.'}
        </p>
      </div>

      {/* Visual User Journey Diagrams */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Journey 1 */}
        <div className="bg-white border border-[#E0DAD0] rounded-lg p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#007B4A]">
                {isRtl ? 'رحلة المستخدم · النموذج 1' : 'User Journey · Model 1'}
              </p>
              <h2 className="text-lg font-semibold text-[#0B1F3A]">
                {isRtl ? 'خدمة مدمجة داخل تطبيق قائم' : 'Embedded Host Service'}
              </h2>
            </div>
            <Layers className="w-5 h-5 text-[#007B4A] shrink-0" />
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              isRtl ? '1. دخول المستخدم إلى البوابة المضيفة (نسك / توكلنا)' : '1. User opens host portal (Nusuk / Tawakkalna style)',
              isRtl ? '2. تصفح قائمة الخدمات أو البحث عن «سُرى»' : '2. Browses services catalog or searches for SURA',
              isRtl ? '3. اختيار مسار الخدمة: أفراد (ضيف الرحمن) أو أعمال (مشغّل)' : '3. Selects service track: Individuals vs. Business',
              isRtl ? '4. فتح واجهة سُرى المدمجة داخل إطار المضيف' : '4. Opens native embedded SURA module inside host chrome',
              isRtl ? '5. تقديم البلاغ أو الرد التشغيلي عبر نفس قاعدة البيانات' : '5. Submits complaint or responds on shared case database',
            ].map((step) => (
              <div
                key={step}
                className="px-3.5 py-2.5 rounded-md bg-[#EFFAF4] border border-[#D1FAE5] text-[#065F46] flex items-center justify-between gap-2"
              >
                <span>{step}</span>
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              </div>
            ))}
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenModel1('nusuk')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#007B4A] text-white hover:bg-[#00643C]"
            >
              <span>{isRtl ? 'تجربة قالب نسك' : 'Try Nusuk-Style Host'}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => onOpenModel1('tawakkalna')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-[#111827] bg-white text-[#111827] hover:bg-[#F3F4F6]"
            >
              <span>{isRtl ? 'تجربة قالب توكلنا' : 'Try Tawakkalna-Style Host'}</span>
            </button>
          </div>
        </div>

        {/* Journey 2 */}
        <div className="bg-white border border-[#E0DAD0] rounded-lg p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#0B1F3A]">
                {isRtl ? 'رحلة المستخدم · النموذج 2' : 'User Journey · Model 2'}
              </p>
              <h2 className="text-lg font-semibold text-[#0B1F3A]">
                {isRtl ? 'التفعيل التلقائي بناءً على الهوية' : 'Identity-Auto Activation'}
              </h2>
            </div>
            <UserCheck className="w-5 h-5 text-[#0F766E] shrink-0" />
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              isRtl ? '1. مصادقة المستخدم عبر النظام المضيف (SSO / هوية موحدة)' : '1. User authenticates via host identity provider (SSO)',
              isRtl ? '2. إصدار رمز هوية موقّع يتضمن الدور ونطاق المزود' : '2. Server issues HMAC-signed token with role & scope',
              isRtl ? '3. تحقق الخادم من الصلاحيات وفرض العزل (RBAC)' : '3. Backend verifies permissions & enforces data isolation',
              isRtl ? '4. تفعيل الواجهة المخصصة آلياً بدون أي اختيار يدوي' : '4. Auto-activates exact role workspace (5 roles supported)',
              isRtl ? '5. تسجيل كل عملية حساسة أو محاولة وصول مرفوضة في التدقيق' : '5. Records sensitive actions & 403 denials in Audit Log',
            ].map((step) => (
              <div
                key={step}
                className="px-3.5 py-2.5 rounded-md bg-[#F2F5F9] border border-[#D8E1EC] text-[#0B1F3A] flex items-center justify-between gap-2"
              >
                <span>{step}</span>
                <KeyRound className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
              </div>
            ))}
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenModel2('acct_provider')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#0B1F3A] text-white hover:bg-[#132B4C]"
            >
              <span>{isRtl ? 'تجربة حساب مزود معزول' : 'Try Scoped Provider Account'}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => onOpenModel2('acct_admin')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-[#0F766E] bg-white text-[#0F766E] hover:bg-[#F0FDFA]"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isRtl ? 'تجربة حساب مدير النظام' : 'Try Admin Audit View'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Side-by-Side Comparison Matrix */}
      <section className="bg-white border border-[#E0DAD0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs md:text-sm">
            <thead className="bg-[#FAF8F4] text-[#0B1F3A] border-b border-[#E5E0D6]">
              <tr>
                <th className="text-start px-5 py-4 font-semibold w-48">
                  {isRtl ? 'معيار المقارنة' : 'Dimension'}
                </th>
                <th className="text-start px-5 py-4 font-semibold text-[#007B4A]">
                  {isRtl ? 'النموذج 1: خدمة مدمجة' : 'Model 1: Embedded Host Service'}
                </th>
                <th className="text-start px-5 py-4 font-semibold text-[#0B1F3A]">
                  {isRtl ? 'النموذج 2: التفعيل التلقائي بالهوية' : 'Model 2: Identity-Auto Activation'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] align-top">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.dimensionEn} className="hover:bg-[#FCFBF9]">
                  <td className="px-5 py-4 font-semibold text-[#0B1F3A]">
                    {isRtl ? row.dimensionAr : row.dimensionEn}
                  </td>
                  <td className="px-5 py-4 text-[#334155] leading-relaxed">
                    {isRtl ? row.m1Ar : row.m1En}
                  </td>
                  <td className="px-5 py-4 text-[#334155] leading-relaxed">
                    {isRtl ? row.m2Ar : row.m2En}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
