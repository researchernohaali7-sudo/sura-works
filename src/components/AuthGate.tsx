import { useState } from 'react';
import {
  Activity,
  Building2,
  ClipboardList,
  Globe,
  KeyRound,
  LogIn,
  ShieldAlert,
} from 'lucide-react';
import { DEMO_ACCOUNTS, type DemoAccountSpec } from '@/src/lib/demoAuth';
import { getText } from '@/src/lib/i18n';
import { HERO_ARCHITECTURE_IMAGE } from '@/src/lib/sampleData';
import type { Language } from '@/src/types/sura';

interface AuthGateProps {
  lang: Language;
  onToggleLang: () => void;
  onDemoLogin: (params: { pin: string; accountId?: string }) => Promise<void>;
  signingIn: boolean;
  errorMessage: string | null;
}

export function AuthGate({
  lang,
  onToggleLang,
  onDemoLogin,
  signingIn,
  errorMessage,
}: AuthGateProps) {
  const t = getText(lang);
  const isRtl = lang === 'ar';

  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [pin, setPin] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const selectedAccount = DEMO_ACCOUNTS.find((a) => a.accountId === selectedAccountId);
  const pinMatchedAccount = DEMO_ACCOUNTS.find((a) => a.pin === pin.trim());

  function handleSelectAccount(account: DemoAccountSpec) {
    setSelectedAccountId(account.accountId);
    setPin(account.pin);
    setLocalError(null);
  }

  function handlePinChange(value: string) {
    const numericOnly = value.replace(/\D/g, '').slice(0, 4);
    setPin(numericOnly);
    setLocalError(null);
    // If user types a known PIN directly, clear mismatching account selection automatically
    if (numericOnly.length === 4) {
      const matched = DEMO_ACCOUNTS.find((a) => a.pin === numericOnly);
      if (matched) {
        setSelectedAccountId(matched.accountId);
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanPin = pin.trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      setLocalError(
        isRtl
          ? 'يرجى إدخال رمز PIN مكون من 4 أرقام (1234 أو 2345 أو 3456 أو 4567 أو 5678).'
          : 'Please enter a 4-digit numeric PIN (1234, 2345, 3456, 4567, or 5678).',
      );
      return;
    }
    setLocalError(null);
    await onDemoLogin({
      pin: cleanPin,
      accountId: selectedAccountId || undefined,
    });
  }

  const displayError = localError || errorMessage;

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
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-6 md:px-10 py-8 md:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Primary architectural showcase */}
          <div className="lg:col-span-6 relative rounded-lg overflow-hidden min-h-[340px] lg:min-h-[600px] bg-[#0B1F3A]">
            <img
              src={HERO_ARCHITECTURE_IMAGE}
              alt="Contemporary Islamic geometric limestone colonnade in Makkah at dusk"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/92 via-[#0B1F3A]/55 to-[#0B1F3A]/20" />

            <div className="relative z-10 h-full flex flex-col justify-end p-8 md:p-10 text-white max-w-xl">
              <p className="text-xs font-medium text-[#99F6E4] tracking-wide mb-3">
                {isRtl
                  ? 'منصة تشغيلية تجريبية لخدمات الحج والعمرة'
                  : 'Hajj & Umrah Operations Platform · Demonstration'}
              </p>
              <h1
                className="text-3xl md:text-4xl font-semibold leading-tight tracking-tight mb-4"
                style={{ textWrap: 'balance' }}
              >
                {t.authHeroTitle}
              </h1>
              <p className="text-sm text-[#E2E8F0] leading-relaxed">{t.authHeroSubtitle}</p>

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

          {/* Right / Simple Internal Demo PIN Login Card */}
          <div className="lg:col-span-6 flex flex-col justify-center bg-white border border-[#E0DAD0] rounded-lg p-6 md:p-8 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#0F766E]">
                {isRtl
                  ? 'تسجيل دخول داخلي تجريبي · بدون Google أو OAuth'
                  : 'Internal Demo Login · No Google or External Auth'}
              </p>
              <h2 className="text-2xl font-semibold text-[#0B1F3A] tracking-tight">
                {t.authCardTitle}
              </h2>
              <p className="text-xs text-[#475569] leading-relaxed">{t.authCardHint}</p>
            </div>

            {/* Prototype-Only Warning Strip */}
            <div className="p-3 rounded-md border border-[#E6D5A8] bg-[#FCF9EE] flex items-start gap-2.5 text-xs text-[#785914]">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#A16207]" />
              <p className="leading-relaxed">
                {isRtl
                  ? 'آلية دخول تجريبية لأغراض العرض والاختبار فقط، ومفصولة عن مصادقة الإنتاج. لا تُستخدم رموز PIN الثابتة كآلية حماية في الأنظمة الفعلية.'
                  : 'Prototype demonstration login only — clearly separated from production authentication. Never use hardcoded PINs for real deployed security.'}
              </p>
            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="sura-demo-account"
                    className="block text-xs font-medium text-[#334155]"
                  >
                    {isRtl ? 'اسم المستخدم / الحساب' : 'Username / Demo Account'}
                  </label>
                  <select
                    id="sura-demo-account"
                    value={selectedAccountId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedAccountId(nextId);
                      const found = DEMO_ACCOUNTS.find((a) => a.accountId === nextId);
                      if (found) setPin(found.pin);
                      setLocalError(null);
                    }}
                    className="w-full h-10 px-3 text-sm border border-[#D8D1C5] rounded-md bg-[#FCFBF9] text-[#0B1F3A] focus:outline-none focus:border-[#0F766E]"
                  >
                    <option value="">
                      {isRtl ? 'تحديد تلقائي حسب PIN...' : 'Auto-detect by PIN...'}
                    </option>
                    {DEMO_ACCOUNTS.map((acc) => (
                      <option key={acc.accountId} value={acc.accountId}>
                        {isRtl
                          ? `${acc.roleLabelAr} (${acc.username})`
                          : `${acc.roleLabelEn} (${acc.username})`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sura-demo-pin" className="block text-xs font-medium text-[#334155]">
                    {isRtl ? 'رمز PIN (4 أرقام)' : 'Numeric PIN (4 digits)'}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3" />
                    <input
                      id="sura-demo-pin"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => handlePinChange(e.target.value)}
                      placeholder="1234"
                      className="w-full h-10 ps-9 pe-3 text-sm font-mono tracking-[0.25em] tabular-nums border border-[#D8D1C5] rounded-md bg-[#FCFBF9] text-[#0B1F3A] focus:outline-none focus:border-[#0F766E]"
                    />
                  </div>
                </div>
              </div>

              {(selectedAccount || pinMatchedAccount) && (
                <p className="text-xs text-[#0F766E]">
                  {isRtl ? 'الوجهة بعد الدخول:' : 'Redirects to:'}{' '}
                  <strong className="font-medium text-[#0B1F3A]">
                    {isRtl
                      ? (selectedAccount || pinMatchedAccount)!.redirectLabelAr
                      : (selectedAccount || pinMatchedAccount)!.redirectLabelEn}
                  </strong>
                </p>
              )}

              {displayError && (
                <div
                  role="alert"
                  className="p-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-xs text-[#991B1B]"
                >
                  {displayError}
                </div>
              )}

              <button
                type="submit"
                disabled={signingIn || pin.length < 4}
                className="w-full h-11 inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-white text-sm font-medium rounded-md hover:bg-[#132B4C] disabled:opacity-50 transition-colors"
              >
                <LogIn className="w-4 h-4 text-[#5EEAD4]" />
                {signingIn
                  ? isRtl
                    ? 'جاري التحقق والدخول...'
                    : 'Validating PIN...'
                  : isRtl
                    ? 'دخول إلى المنصة'
                    : 'Log in to SURA'}
              </button>
            </form>

            {/* Role-Based Demo Account Selector Table */}
            <div className="pt-4 border-t border-[#E5E0D6] space-y-2.5">
              <p className="text-xs font-semibold text-[#334155]">
                {isRtl
                  ? 'حسابات العرض الجاهزة (اضغط لاختيار الحساب وتعبئة الرمز)'
                  : 'Ready-to-Use Demo Accounts (click to select & fill PIN)'}
              </p>

              <div className="border border-[#E5E0D6] rounded-md divide-y divide-[#EFECE4] overflow-hidden">
                {DEMO_ACCOUNTS.map((acc) => {
                  const isSelected = selectedAccountId === acc.accountId;
                  return (
                    <button
                      key={acc.accountId}
                      type="button"
                      onClick={() => handleSelectAccount(acc)}
                      className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-start text-xs transition-colors ${
                        isSelected
                          ? 'bg-[#F0FDFA] text-[#0B1F3A]'
                          : 'bg-white hover:bg-[#FAF8F4] text-[#334155]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[#0B1F3A]">
                          {isRtl ? acc.roleLabelAr : acc.roleLabelEn}
                        </span>
                        <span className="text-[#64748B]">
                          {' '}· {isRtl ? acc.roleLabelEn : acc.roleLabelAr}
                        </span>
                        <p className="text-[11px] text-[#64748B] truncate">
                          {isRtl ? acc.redirectLabelAr : acc.redirectLabelEn}
                        </p>
                      </div>
                      <span
                        className={`font-mono font-semibold tabular-nums px-2 py-1 rounded border shrink-0 ${
                          isSelected
                            ? 'border-[#0F766E] bg-white text-[#0F766E]'
                            : 'border-[#E0DAD0] bg-[#FCFBF9] text-[#0B1F3A]'
                        }`}
                      >
                        {acc.pin}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
