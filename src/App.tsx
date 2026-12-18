import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Globe, LogOut, Menu, X } from 'lucide-react';
import { AuthGate } from '@/src/components/AuthGate';
import { CaseDrawer } from '@/src/components/CaseDrawer';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { Model1Embedded } from '@/src/components/Model1Embedded';
import { Model2IdentityAuto } from '@/src/components/Model2IdentityAuto';
import { OperationsPortal } from '@/src/components/OperationsPortal';
import { PilgrimPortal } from '@/src/components/PilgrimPortal';
import { PrototypeComparison } from '@/src/components/PrototypeComparison';
import { ProviderPortal } from '@/src/components/ProviderPortal';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  ensureUserProfile,
  loadReferenceCatalogs,
  seedSampleEnvironment,
  updateUserPreferences,
} from '@/src/lib/caseService';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '@/src/lib/firebase';
import { getText } from '@/src/lib/i18n';
import {
  AVATAR_SUPERVISOR_IMAGE,
  SIMULATED_ESCALATION_POLICIES,
  SIMULATED_OBLIGATIONS,
  SIMULATED_PROVIDERS,
} from '@/src/lib/sampleData';
import type {
  AppSection,
  EscalationPolicy,
  Language,
  OperationalCase,
  ServiceObligation,
  ServiceProvider,
  WorkspaceRole,
} from '@/src/types/sura';

type ToastState = { message: string; kind: 'success' | 'error' } | null;

function SuraShell() {
  const [lang, setLang] = useState<Language>('en');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [section, setSection] = useState<AppSection>('model1');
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

  const t = getText(lang);
  const isRtl = lang === 'ar';

  // Sync HTML direction and lang for true Arabic RTL / English LTR
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  // One-time Firestore connection health check
  useEffect(() => {
    void testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const profile = await ensureUserProfile(lang);
          setRoleView(profile.workspaceRole || 'pilgrim');
          if (profile.preferredLang) setLang(profile.preferredLang);
          const catalogs = await loadReferenceCatalogs();
          setProviders(catalogs.providers);
          setObligations(catalogs.obligations);
          setPolicies(catalogs.policies);
        } catch (err) {
          console.error('Profile initialization error:', err);
        }
      } else {
        setCases([]);
        setSelectedCaseId(null);
      }
    });
    return unsub;
  }, []);

  // Real-time bounded listener for shared cases (gated strictly on authReady + uid)
  const uid = user?.uid;
  const isAdmin = Boolean(user?.emailVerified && user.email === ADMIN_BOOTSTRAP_EMAIL);

  useEffect(() => {
    if (!authReady || !uid) return;
    const casesPath = 'cases';
    const q = isAdmin
      ? query(collection(db, casesPath), limit(60))
      : query(collection(db, casesPath), where('reporterUid', '==', uid), limit(60));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => d.data() as OperationalCase)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setCases(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, casesPath);
      },
    );
    return unsubscribe;
  }, [authReady, uid, isAdmin]);

  function showToast(message: string, kind: 'success' | 'error' = 'success') {
    setToast({ message, kind });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4200);
  }

  function handleToggleLang() {
    const next: Language = lang === 'en' ? 'ar' : 'en';
    setLang(next);
    if (user) {
      void updateUserPreferences({ preferredLang: next });
    }
  }

  function handleSwitchRole(next: WorkspaceRole) {
    setRoleView(next);
    setMobileMenuOpen(false);
    if (user) {
      void updateUserPreferences({ workspaceRole: next });
    }
  }

  async function handleSignIn() {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Sign-in was cancelled or blocked. Please try again.',
      );
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    showToast(isRtl ? 'تم تسجيل الخروج.' : 'Signed out.');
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

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center">
        <p className="text-sm text-[#475569]">Loading SURA | سُرى...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        lang={lang}
        onToggleLang={handleToggleLang}
        onSignIn={handleSignIn}
        signingIn={signingIn}
        errorMessage={authError}
      />
    );
  }

  const selectedCase = selectedCaseId ? cases.find((c) => c.id === selectedCaseId) || null : null;

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0B1F3A] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E0DAD0]">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setSection('comparison')}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0"
          >
            <span>{isRtl ? t.brandArabic : t.brandName}</span>
            <span className="text-[#A69271] font-normal text-sm" aria-hidden="true">|</span>
            <span className="text-sm font-medium text-[#475569]">
              {isRtl ? t.brandName : t.brandArabic}
            </span>
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {(
              [
                { id: 'model1', label: isRtl ? 'النموذج 1: مدمجة' : 'Model 1: Embedded' },
                { id: 'model2', label: isRtl ? 'النموذج 2: بالهوية' : 'Model 2: Identity' },
                { id: 'comparison', label: isRtl ? 'المقارنة' : 'Comparison' },
                { id: 'core', label: isRtl ? 'المنصة الأساسية' : 'Core Platform' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  section === item.id
                    ? 'border-[#0F766E] text-[#0B1F3A]'
                    : 'border-transparent text-[#64748B] hover:text-[#0B1F3A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Language toggle & compact user sign-out */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B1F3A] border border-[#D8D1C5] rounded-md bg-[#FCFBF9] hover:bg-[#F2EFE8] transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[#0F766E]" />
              {isRtl ? 'English' : 'العربية'}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              title={t.signOut}
              className="hidden sm:inline-flex items-center gap-2 ps-1.5 pe-3 py-1 rounded-md border border-[#E0DAD0] bg-white hover:bg-[#F2EFE8] text-xs font-medium text-[#334155] whitespace-nowrap shrink-0"
            >
              <img
                src={user.photoURL || AVATAR_SUPERVISOR_IMAGE}
                alt={user.displayName || 'Account'}
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded object-cover"
              />
              <LogOut className="w-3.5 h-3.5 text-[#64748B]" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="md:hidden p-2 rounded-md border border-[#D8D1C5] bg-white text-[#0B1F3A]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E5E0D6] bg-white px-4 py-3 space-y-1">
            {(
              [
                { id: 'model1', label: isRtl ? 'النموذج 1: خدمة مدمجة' : 'Model 1: Embedded Service' },
                { id: 'model2', label: isRtl ? 'النموذج 2: التفعيل بالهوية' : 'Model 2: Identity-Auto' },
                { id: 'comparison', label: isRtl ? 'المقارنة والرحلات' : 'Prototype Comparison' },
                { id: 'core', label: isRtl ? 'المنصة الأساسية' : 'Core Platform' },
              ] as const
            ).map((item) => (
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
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full text-start px-3 py-2.5 text-sm text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md"
            >
              {t.signOut}
            </button>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-8 py-6 md:py-8">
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
            lang={lang}
            cases={cases}
            providers={providers}
            obligations={obligations}
            policies={policies}
            currentUserUid={uid}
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
              <div className="flex items-center gap-1 p-1 bg-[#EDE9E0] rounded-lg">
                {(
                  [
                    { id: 'pilgrim', label: t.navPilgrim },
                    { id: 'operator', label: t.navOps },
                    { id: 'provider', label: t.navProvider },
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
                {isRtl
                  ? 'جميع النماذج متصلة بنفس قاعدة البيانات المشتركة'
                  : 'All workspaces share the same live Firestore case database'}
              </p>
            </div>

            {roleView === 'pilgrim' && (
              <PilgrimPortal
                lang={lang}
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
          <p>{t.disclaimerFooter}</p>
          <p className="font-mono whitespace-nowrap">SURA | سُرى</p>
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
