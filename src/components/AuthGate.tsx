import { Globe, ShieldCheck, ClipboardList, Building2, Activity } from 'lucide-react';
import { getText } from '@/src/lib/i18n';
import { HERO_ARCHITECTURE_IMAGE } from '@/src/lib/sampleData';
import type { Language } from '@/src/types/sura';

interface AuthGateProps {
  lang: Language;
  onToggleLang: () => void;
  onSignIn: () => void;
  signingIn: boolean;
  errorMessage: string | null;
}

export function AuthGate({
  lang,
  onToggleLang,
  onSignIn,
  signingIn,
  errorMessage,
}: AuthGateProps) {
  const t = getText(lang);
  const isRtl = lang === 'ar';

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0B1F3A] flex flex-col">
      {/* Minimal single-line top bar */}
      <header className="w-full max-w-[1360px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between border-b border-[#E0DAD0]">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <span className="text-xl font-bold tracking-tight text-[#0B1F3A]">
            {isRtl ? t.brandArabic : t.brandName}
          </span>
          <span className="text-[#A69271] text-sm" aria-hidden="true">|</span>
          <span className="text-sm font-medium text-[#475569]">
            {isRtl ? t.brandName : t.brandArabic}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleLang}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#0B1F3A] border border-[#D8D1C5] rounded-md bg-white hover:bg-[#F2EFE8] transition-colors whitespace-nowrap shrink-0"
        >
          <Globe className="w-3.5 h-3.5 text-[#0F766E]" />
          {isRtl ? 'English' : 'العربية'}
        </button>
      </header>

      {/* Main split architectural layout */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-6 md:px-10 py-10 md:py-14 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left / primary visual showcase */}
          <div className="lg:col-span-7 relative rounded-lg overflow-hidden min-h-[360px] lg:min-h-[540px] bg-[#0B1F3A]">
            <img
              src={HERO_ARCHITECTURE_IMAGE}
              alt="Contemporary Islamic geometric limestone colonnade in Makkah at dusk"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/92 via-[#0B1F3A]/55 to-[#0B1F3A]/20" />

            <div className="relative z-10 h-full flex flex-col justify-end p-8 md:p-10 text-white max-w-2xl">
              <p className="text-xs font-medium text-[#99F6E4] tracking-wide mb-3">
                {isRtl ? 'منصة تشغيلية تجريبية لخدمات الحج والعمرة' : 'Hajj & Umrah Operations Platform · Demonstration'}
              </p>
              <h1
                className="text-3xl md:text-4xl font-semibold leading-tight tracking-tight mb-4"
                style={{ textWrap: 'balance' }}
              >
                {t.authHeroTitle}
              </h1>
              <p className="text-sm md:text-base text-[#E2E8F0] leading-relaxed">
                {t.authHeroSubtitle}
              </p>

              <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-white font-semibold">
                    <ClipboardList className="w-4 h-4 text-[#5EEAD4]" />
                    <span>{t.authRolePilgrim}</span>
                  </div>
                  <p className="text-[#CBD5E1] leading-relaxed">{t.authRolePilgrimDesc}</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-white font-semibold">
                    <Activity className="w-4 h-4 text-[#5EEAD4]" />
                    <span>{t.authRoleOps}</span>
                  </div>
                  <p className="text-[#CBD5E1] leading-relaxed">{t.authRoleOpsDesc}</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-white font-semibold">
                    <Building2 className="w-4 h-4 text-[#5EEAD4]" />
                    <span>{t.authRoleProvider}</span>
                  </div>
                  <p className="text-[#CBD5E1] leading-relaxed">{t.authRoleProviderDesc}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right / sign-in sheet */}
          <div className="lg:col-span-5 flex flex-col justify-center bg-white border border-[#E0DAD0] rounded-lg p-8 md:p-10">
            <div className="space-y-6">
              <div>
                <p className="text-xs font-medium text-[#0F766E] mb-2">
                  {isRtl ? 'بوابة موحّدة · سُرى' : 'Unified Access · SURA'}
                </p>
                <h2 className="text-2xl font-semibold text-[#0B1F3A] tracking-tight">
                  {t.authCardTitle}
                </h2>
                <p className="text-sm text-[#475569] leading-relaxed mt-2">
                  {t.authCardHint}
                </p>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="p-3.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-xs text-[#991B1B] leading-relaxed"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="w-full h-11 inline-flex items-center justify-center gap-2.5 bg-[#0B1F3A] text-white text-sm font-medium rounded-md hover:bg-[#132B4C] disabled:opacity-60 transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-[#5EEAD4]" />
                {signingIn ? (isRtl ? 'جاري تسجيل الدخول...' : 'Signing in...') : t.signInGoogle}
              </button>

              <div className="pt-5 border-t border-[#E5E0D6] space-y-3 text-xs text-[#64748B] leading-relaxed">
                <p className="font-medium text-[#334155]">
                  {isRtl ? 'إفصاح مهم حول البيانات والتكاملات:' : 'Transparency & Data Notice:'}
                </p>
                <p>{t.simulatedNotice}</p>
                <p>
                  {isRtl
                    ? 'نتائج الذكاء الاصطناعي استرشادية لدعم العمليات فقط ولا تمثل قراراً نظامياً أو تعاقدياً ملزماً.'
                    : 'AI classification and obligation suggestions are strictly advisory and never constitute legally binding or regulatory decisions.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
