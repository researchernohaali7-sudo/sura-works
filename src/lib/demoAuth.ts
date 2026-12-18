/**
 * PROTOTYPE DEMONSTRATION AUTHENTICATION ONLY.
 *
 * Clearly separated from production authentication.
 * Never use hardcoded demo PINs or client-side role routing as a security
 * mechanism in a real deployed application.
 */
import type { IdentityRole, IdentitySessionResponse } from '@/src/types/sura';

export interface DemoAccountSpec {
  accountId:
    | 'acct_pilgrim'
    | 'acct_operator'
    | 'acct_provider'
    | 'acct_supervisor'
    | 'acct_admin';
  username: string;
  role: IdentityRole;
  pin: string;
  roleLabelEn: string;
  roleLabelAr: string;
  displayNameEn: string;
  displayNameAr: string;
  departmentEn: string;
  departmentAr: string;
  redirectLabelEn: string;
  redirectLabelAr: string;
}

export const DEMO_ACCOUNTS: DemoAccountSpec[] = [
  {
    accountId: 'acct_pilgrim',
    username: 'pilgrim',
    role: 'pilgrim',
    pin: '1234',
    roleLabelEn: 'Pilgrim',
    roleLabelAr: 'ضيف الرحمن',
    displayNameEn: 'Ahmad Al-Qahtani',
    displayNameAr: 'أحمد القحطاني',
    departmentEn: 'Guest of Allah · Reporting',
    departmentAr: 'تقديم البلاغات وتتبعها',
    redirectLabelEn: 'Pilgrim Reporting Interface',
    redirectLabelAr: 'واجهة إبلاغ ضيف الرحمن',
  },
  {
    accountId: 'acct_operator',
    username: 'operator',
    role: 'operator',
    pin: '2345',
    roleLabelEn: 'Service Operator',
    roleLabelAr: 'المشغّل',
    displayNameEn: 'Khalid Al-Harbi',
    displayNameAr: 'خالد الحربي',
    departmentEn: 'Operations Triage Desk',
    departmentAr: 'مكتب التشغيل والفرز',
    redirectLabelEn: 'Operator Dashboard',
    redirectLabelAr: 'لوحة المشغّل والعمليات',
  },
  {
    accountId: 'acct_provider',
    username: 'provider',
    role: 'provider_rep',
    pin: '3456',
    roleLabelEn: 'Service Provider',
    roleLabelAr: 'مقدم الخدمة',
    displayNameEn: 'Faisal Al-Otaibi',
    displayNameAr: 'فيصل العتيبي',
    departmentEn: 'Al-Safwa Hospitality Group (Sample)',
    departmentAr: 'مجموعة الصفوة للضيافة (عينة)',
    redirectLabelEn: 'Service Provider Portal',
    redirectLabelAr: 'بوابة مقدم الخدمة',
  },
  {
    accountId: 'acct_supervisor',
    username: 'supervisor',
    role: 'supervisor',
    pin: '4567',
    roleLabelEn: 'Supervisor',
    roleLabelAr: 'المشرف',
    displayNameEn: 'Nora Al-Dossary',
    displayNameAr: 'نورة الدوسري',
    departmentEn: 'Oversight & SLA Governance',
    departmentAr: 'الإشراف ومؤشرات SLA',
    redirectLabelEn: 'Supervisor Dashboard',
    redirectLabelAr: 'لوحة المشرف والتحقق',
  },
  {
    accountId: 'acct_admin',
    username: 'admin',
    role: 'admin',
    pin: '5678',
    roleLabelEn: 'Administrator',
    roleLabelAr: 'مدير النظام',
    displayNameEn: 'Tariq Al-Sulaiman',
    displayNameAr: 'طارق السليمان',
    departmentEn: 'Platform Config & Audit',
    departmentAr: 'إدارة النظام والتدقيق',
    redirectLabelEn: 'Administrator Dashboard',
    redirectLabelAr: 'لوحة مدير النظام',
  },
];

export interface DemoSession {
  accountId: DemoAccountSpec['accountId'];
  username: string;
  role: IdentityRole;
  displayNameEn: string;
  displayNameAr: string;
  roleLabelEn: string;
  roleLabelAr: string;
  scopedProviderId?: string;
  token: string;
  expiresAt: string;
  loggedInAt: string;
  isDemoAuth: true;
}

const DEMO_SESSION_KEY = 'sura_demo_session_v1';

export function loadStoredDemoSession(): DemoSession | null {
  try {
    const raw = window.sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoSession;
    if (!parsed?.accountId || !parsed?.role || !parsed?.token) return null;
    if (parsed.expiresAt && Date.now() > new Date(parsed.expiresAt).getTime()) {
      window.sessionStorage.removeItem(DEMO_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveDemoSession(session: DemoSession): void {
  try {
    window.sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota issues in restricted iframes
  }
}

export function clearDemoSession(): void {
  try {
    window.sessionStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // ignore
  }
}

export async function authenticateDemoPin(params: {
  pin: string;
  accountId?: string;
}): Promise<DemoSession> {
  const cleanPin = params.pin.trim();
  if (!/^\d{4}$/.test(cleanPin)) {
    throw new Error('Please enter a valid 4-digit demo PIN.');
  }

  const res = await fetch('/api/demo-auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      pin: cleanPin,
      accountId: params.accountId || undefined,
    }),
  });

  const data = (await res.json()) as IdentitySessionResponse & { message?: string; error?: string };
  if (!res.ok || !data.token || !data.identity) {
    throw new Error(data.message || 'Invalid demo PIN. Use 1234, 2345, 3456, 4567, or 5678.');
  }

  const spec = DEMO_ACCOUNTS.find((a) => a.accountId === data.identity.accountId) || DEMO_ACCOUNTS[0];

  const session: DemoSession = {
    accountId: spec.accountId,
    username: spec.username,
    role: data.identity.role,
    displayNameEn: spec.displayNameEn,
    displayNameAr: spec.displayNameAr,
    roleLabelEn: spec.roleLabelEn,
    roleLabelAr: spec.roleLabelAr,
    scopedProviderId: data.identity.scopedProviderId,
    token: data.token,
    expiresAt: data.expiresAt,
    loggedInAt: new Date().toISOString(),
    isDemoAuth: true,
  };
  saveDemoSession(session);
  return session;
}

export function getRedirectTargetForRole(role: IdentityRole): {
  section: 'core' | 'model2';
  roleView: 'pilgrim' | 'operator' | 'provider';
  model2AccountId: string | null;
} {
  switch (role) {
    case 'pilgrim':
      return { section: 'core', roleView: 'pilgrim', model2AccountId: null };
    case 'operator':
      return { section: 'core', roleView: 'operator', model2AccountId: null };
    case 'provider_rep':
      return { section: 'core', roleView: 'provider', model2AccountId: null };
    case 'supervisor':
      return { section: 'model2', roleView: 'operator', model2AccountId: 'acct_supervisor' };
    case 'admin':
      return { section: 'model2', roleView: 'operator', model2AccountId: 'acct_admin' };
    default:
      return { section: 'core', roleView: 'pilgrim', model2AccountId: null };
  }
}
