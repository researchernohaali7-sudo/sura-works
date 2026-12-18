import { useEffect, useState } from 'react';
import { Globe, Menu, MoonStar, X } from 'lucide-react';
import { CaseDrawer } from '@/src/components/CaseDrawer';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { Model1Embedded } from '@/src/components/Model1Embedded';
import { Model2IdentityAuto } from '@/src/components/Model2IdentityAuto';
import { OperationsPortal } from '@/src/components/OperationsPortal';
import { PilgrimPortal } from '@/src/components/PilgrimPortal';
import { PrototypeComparison } from '@/src/components/PrototypeComparison';
import { ProviderPortal } from '@/src/components/ProviderPortal';
import { SuraHome } from '@/src/components/SuraHome';
import {
  loadReferenceCatalogs,
  seedSampleEnvironment,
  subscribeDemoCases,
} from '@/src/lib/caseService';
import {
  GLOBAL_COPY,
  GLOBAL_LANGUAGES,
  getLangMeta,
  type AppLanguage,
} from '@/src/lib/globalLanguages';
import {
  SIMULATED_ESCALATION_POLICIES,
  SIMULATED_OBLIGATIONS,
  SIMULATED_PROVIDERS,
} from '@/src/lib/sampleData';
import type {
  AppSection,
  EscalationPolicy,
  OperationalCase,
  ServiceObligation,
  ServiceProvider,
  WorkspaceRole,
} from '@/src/types/sura';

type ToastState = { message: string; kind: 'success' | 'error' } | null;
type FontScale = 'sm' | 'md' | 'lg' | 'xl';

const FONT_SCALES: FontScale[] = ['sm', 'md', 'lg', 'xl'];
const LANG_STORAGE_KEY = 'sura_app_lang_v1';
const FONT_STORAGE_KEY = 'sura_font_scale_v1';

function readStoredLang(): AppLanguage {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY) as AppLanguage | null;
    if (saved && GLOBAL_LANGUAGES.some((l) => l.code === saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'ar';
}

function readStoredFontScale(): FontScale {
  try {
    const saved = window.localStorage.getItem(FONT_STORAGE_KEY) as FontScale | null;
    if (saved && FONT_SCALES.includes(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'md';
}

function SuraShell() {
  const [appLang, setAppLang] = useState<AppLanguage>(() => readStoredLang());
  const [fontScale, setFontScale] = useState<FontScale>(() => readStoredFontScale());

  // Open directly on the spiritual SURA / Haram home page — NO login or verification gate
  const [section, setSection] = useState<AppSection>('home');
  const [model1Host, setModel1Host] = useState<'nusuk' | 'tawakkalna'>('nusuk');
  const [model2InitialAccount, setModel2InitialAccount] = useState<string | null>(null);
  const [roleView, setRoleView] = useState<WorkspaceRole>('pilgrim');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [cases, setCases] = useState<OperationalCase[]>([]);
  const [providers, setProviders] = useState<ServiceProvider[]>(SIMULATED_PROVIDERS);
  const [obligations, setObligations] = useState<ServiceObligation[]>(SIMULATED_OBLIGATIONS);
  const [policies, setPolicies] = useState<EscalationPolicy[]>(SIMULATED_ESCALATION_POLICIES);

  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [providerFocusCaseId, setProviderFocusCaseId] = useState<string | null>(null);
  const [sessionPreviews, setSessionPreviews] = useState<Record<string, string>>({});
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const langMeta = getLangMeta(appLang);
  const copy = GLOBAL_COPY[appLang];
  const lang = langMeta.coreLang;
  const isRtl = langMeta.dir === 'rtl';

  // Sync HTML direction and lang for true RTL (Arabic/Urdu) & LTR (EN/ID/TR/FR)
  useEffect(() => {
    document.documentElement.dir = langMeta.dir;
    document.documentElement.lang = appLang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, appLang);
    } catch {
      // ignore
    }
  }, [appLang, langMeta.dir]);

  // Sync accessible root font-size scaling across the entire platform
  useEffect(() => {
    document.documentElement.dataset.fontScale = fontScale;
    try {
      window.localStorage.setItem(FONT_STORAGE_KEY, fontScale);
    } catch {
      // ignore
    }
  }, [fontScale]);

  // Load reference catalogs and subscribe immediately to live local case store
  useEffect(() => {
    let active = true;
    loadReferenceCatalogs()
      .then((catalogs) => {
        if (!active) return;
        setProviders(catalogs.providers);
        setObligations(catalogs.obligations);
        setPolicies(catalogs.policies);
      })
      .catch(() => {
        // fallback already seeded
      });

    const unsub = subscribeDemoCases((nextCases) => {
      if (active) setCases(nextCases);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  function showToast(message: string, kind: 'success' | 'error' = 'success') {
    setToast({ message, kind });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4200);
  }

  function handleDecreaseFont() {
    setFontScale((prev) => {
      const idx = FONT_SCALES.indexOf(prev);
      return FONT_SCALES[Math.max(0, idx - 1)];
    });
  }

  function handleIncreaseFont() {
    setFontScale((prev) => {
      const idx = FONT_SCALES.indexOf(prev);
      return FONT_SCALES[Math.min(FONT_SCALES.length - 1, idx + 1)];
    });
  }

  function handleSwitchRole(next: WorkspaceRole) {
    setRoleView(next);
    setMobileMenuOpen(false);
  }

  async function handleSeedSampleData() {
    setSeeding(true);
    try {
      const res = await seedSampleEnvironment();
      showToast(
        isRtl
          ? `تم تحميل ${res.seededCount} حالات تجريبية بنجاح.`
          : `Loaded ${res.seededCount} simulated sample cases.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load sample data.', 'error');
    } finally {
      setSeeding(false);
    }
  }

  function handleRegisterPreview(fileName: string, url: string) {
    setSessionPreviews((prev) => ({ ...prev, [fileName]: url }));
  }

  const selectedCase = selectedCaseId ? cases.find((c) => c.id === selectedCaseId) || null : null;

  const navItems: { id: AppSection; label: string }[] = [
    { id: 'home', label: copy.navHome },
    { id: 'core', label: copy.navCore },
    { id: 'model1', label: copy.navModel1 },
    { id: 'model2', label: copy.navModel2 },
    { id: 'comparison', label: copy.navComparison },
  ];

  const fontScalePercent =
    fontScale === 'sm' ? '90%' : fontScale === 'md' ? '100%' : fontScale === 'lg' ? '112%' : '125%';

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0B1F3A] flex flex-col">
      {/* Clean 3-Zone Top Bar with Font Size Control & 6-Language Selector */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E0DAD0]">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand wordmark with subtle crescent emblem */}
          <button
            type="button"
            onClick={() => setSection('home')}
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-md bg-[#0B1F3A] text-[#C9A96E] flex items-center justify-center shrink-0">
              <MoonStar className="w-4 h-4" />
            </span>
            <span>{isRtl ? 'سُرى' : 'SURA'}</span>
            <span className="text-[#C9A96E] font-normal text-sm hidden sm:inline" aria-hidden="true">|</span>
            <span className="text-sm font-medium text-[#475569] hidden sm:inline">
              {isRtl ? 'SURA' : 'سُرى'}
            </span>
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  section === item.id
                    ? 'border-[#C9A96E] text-[#0B1F3A]'
                    : 'border-transparent text-[#64748B] hover:text-[#0B1F3A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Font size control + 6-language selector */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Accessible Font Size Stepper */}
            <div
              className="hidden sm:inline-flex items-center rounded-md border border-[#D8D1C5] bg-[#FCFBF9] overflow-hidden"
              role="group"
              aria-label={copy.fontSizeLabel}
            >
              <button
                type="button"
                onClick={handleDecreaseFont}
                disabled={fontScale === 'sm'}
                title={`${copy.fontSizeLabel} −`}
                className="px-2 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-[#F2EFE8] disabled:opacity-35 transition-colors"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setFontScale('md')}
                title={copy.fontSizeLabel}
                className="px-2 py-1.5 text-[11px] font-mono tabular-nums text-[#64748B] border-x border-[#E5E0D6] hover:bg-[#F2EFE8]"
              >
                {fontScalePercent}
              </button>
              <button
                type="button"
                onClick={handleIncreaseFont}
                disabled={fontScale === 'xl'}
                title={`${copy.fontSizeLabel} +`}
                className="px-2 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-[#F2EFE8] disabled:opacity-35 transition-colors"
              >
                A+
              </button>
            </div>

            {/* 6-Language Global Selector */}
            <div className="relative inline-flex items-center">
              <Globe className="w-3.5 h-3.5 text-[#0F766E] absolute start-2.5 pointer-events-none" />
              <select
                aria-label={copy.languageLabel}
                value={appLang}
                onChange={(e) => setAppLang(e.target.value as AppLanguage)}
                className="h-9 ps-8 pe-3 text-xs font-medium text-[#0B1F3A] border border-[#D8D1C5] rounded-md bg-[#FCFBF9] hover:bg-[#F2EFE8] focus:outline-none focus:border-[#0F766E] cursor-pointer"
              >
                {GLOBAL_LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="lg:hidden p-2 rounded-md border border-[#D8D1C5] bg-white text-[#0B1F3A]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation & font-size drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E5E0D6] bg-white px-4 py-3 space-y-2">
            <div className="space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-start px-3 py-2.5 text-sm font-medium rounded-md ${
                    section === item.id
                      ? 'bg-[#F0FDFA] text-[#0F766E]'
                      : 'text-[#334155] hover:bg-[#FAF8F4]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-[#EFECE4] flex items-center justify-between gap-3 px-1">
              <span className="text-xs font-medium text-[#475569]">{copy.fontSizeLabel}</span>
              <div className="inline-flex items-center rounded-md border border-[#D8D1C5] bg-[#FCFBF9] overflow-hidden">
                <button
                  type="button"
                  onClick={handleDecreaseFont}
                  disabled={fontScale === 'sm'}
                  className="px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] disabled:opacity-35"
                >
                  A-
                </button>
                <span className="px-2.5 py-1.5 text-xs font-mono text-[#64748B] border-x border-[#E5E0D6]">
                  {fontScalePercent}
                </span>
                <button
                  type="button"
                  onClick={handleIncreaseFont}
                  disabled={fontScale === 'xl'}
                  className="px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] disabled:opacity-35"
                >
                  A+
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-8 py-6 md:py-8">
        {section === 'home' && (
          <SuraHome
            appLang={appLang}
            cases={cases}
            onChangeLanguage={setAppLang}
            onEnterCore={(role) => {
              setRoleView(role);
              setSection('core');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onEnterEcosystem={(tab) => {
              setSection(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {section === 'model1' && (
          <Model1Embedded
            key={model1Host}
            lang={lang}
            cases={cases}
            providers={providers}
            obligations={obligations}
            initialHost={model1Host}
            onOpenCase={(c) => setSelectedCaseId(c.id)}
            onRegisterPreview={handleRegisterPreview}
            onToast={showToast}
          />
        )}

        {section === 'model2' && (
          <Model2IdentityAuto
            key={model2InitialAccount || 'none'}
            lang={lang}
            cases={cases}
            providers={providers}
            obligations={obligations}
            policies={policies}
            currentUserUid="acct_pilgrim"
            initialAccountId={model2InitialAccount}
            onOpenCase={(c) => setSelectedCaseId(c.id)}
            onUpdatePolicy={(updated) => {
              setPolicies((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
            }}
            onToast={showToast}
          />
        )}

        {section === 'comparison' && (
          <PrototypeComparison
            lang={lang}
            onOpenModel1={(host) => {
              setModel1Host(host);
              setSection('model1');
            }}
            onOpenModel2={(accountId) => {
              setModel2InitialAccount(accountId || null);
              setSection('model2');
            }}
          />
        )}

        {section === 'core' && (
          <div className="space-y-6">
            {/* In-page workspace selector for Core Platform */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EDE9E0] rounded-lg">
                {(
                  [
                    { id: 'pilgrim', label: copy.pillar1Title },
                    { id: 'operator', label: copy.pillar2Title },
                    { id: 'provider', label: copy.pillar3Title },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSwitchRole(item.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      roleView === item.id
                        ? 'bg-white text-[#0B1F3A] shadow-xs'
                        : 'text-[#475569] hover:text-[#0B1F3A]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#64748B]">
                {copy.languagesSubtitle}
              </p>
            </div>

            {roleView === 'pilgrim' && (
              <PilgrimPortal
                lang={lang}
                preferredPilgrimLang={appLang}
                cases={cases}
                providers={providers}
                obligations={obligations}
                onCaseCreated={(created) => {
                  setSelectedCaseId(created.id);
                }}
                onOpenCase={(c) => setSelectedCaseId(c.id)}
                onRegisterPreview={handleRegisterPreview}
                onToast={showToast}
              />
            )}

            {roleView === 'operator' && (
              <OperationsPortal
                lang={lang}
                cases={cases}
                providers={providers}
                policies={policies}
                seeding={seeding}
                onSeedSampleData={handleSeedSampleData}
                onOpenCase={(c) => setSelectedCaseId(c.id)}
                onUpdatePolicy={(updated) => {
                  setPolicies((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
                }}
                onToast={showToast}
              />
            )}

            {roleView === 'provider' && (
              <ProviderPortal
                lang={lang}
                cases={cases}
                providers={providers}
                obligations={obligations}
                focusedCaseId={providerFocusCaseId}
                onOpenCase={(c) => setSelectedCaseId(c.id)}
                onRegisterPreview={handleRegisterPreview}
                onToast={showToast}
              />
            )}
          </div>
        )}
      </main>

      {/* Quiet transparency footer */}
      <footer className="border-t border-[#E0DAD0] bg-[#FCFBF9] py-4 px-4 md:px-8">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <p>{copy.footerNotice}</p>
          <p className="font-mono whitespace-nowrap">سُرى | SURA</p>
        </div>
      </footer>

      {/* Shared Case Dossier Slide-Over */}
      <CaseDrawer
        caseItem={selectedCase}
        lang={lang}
        providers={providers}
        obligations={obligations}
        sessionPreviews={sessionPreviews}
        onClose={() => setSelectedCaseId(null)}
        onJumpToProvider={(c) => {
          setProviderFocusCaseId(c.id);
          setSelectedCaseId(null);
          setSection('core');
          handleSwitchRole('provider');
        }}
        onToast={showToast}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 end-5 z-50 max-w-md px-4 py-3 rounded-md border text-xs font-medium shadow-md ${
            toast.kind === 'error'
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              : 'bg-[#0B1F3A] border-[#0B1F3A] text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SuraShell />
    </ErrorBoundary>
  );
}
