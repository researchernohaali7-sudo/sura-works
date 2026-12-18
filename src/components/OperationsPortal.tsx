import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Database,
  Globe,
  Link2,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  formatTimeRemaining,
  getText,
  MULTILINGUAL_ROADMAP,
  STATUS_LABELS,
  URGENCY_LABELS,
} from '@/src/lib/i18n';
import { computeProviderRiskIndex, PROPOSED_INTEGRATIONS } from '@/src/lib/sampleData';
import { saveEscalationPolicyLocal } from '@/src/lib/caseService';
import type {
  CaseCategory,
  CaseStatus,
  EscalationPolicy,
  Language,
  OperationalCase,
  PatternInsight,
  ServiceProvider,
} from '@/src/types/sura';

interface OperationsPortalProps {
  lang: Language;
  cases: OperationalCase[];
  providers: ServiceProvider[];
  policies: EscalationPolicy[];
  seeding: boolean;
  onSeedSampleData: () => void;
  onOpenCase: (caseItem: OperationalCase) => void;
  onUpdatePolicy: (policy: EscalationPolicy) => void;
  onToast: (message: string, kind?: 'success' | 'error') => void;
}

type OpsTab = 'overview' | 'cases' | 'escalations' | 'integrations';

export function OperationsPortal({
  lang,
  cases,
  providers,
  policies,
  seeding,
  onSeedSampleData,
  onOpenCase,
  onUpdatePolicy,
  onToast,
}: OperationsPortalProps) {
  const t = getText(lang);
  const isRtl = lang === 'ar';

  const [tab, setTab] = useState<OpsTab>('overview');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CaseCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CaseStatus>('all');

  const [patterns, setPatterns] = useState<PatternInsight[]>([]);
  const [loadingPatterns, setLoadingPatterns] = useState(false);

  // KPI metrics derived dynamically from shared Firestore cases
  const metrics = useMemo(() => {
    const now = Date.now();
    const total = cases.length;
    const resolved = cases.filter((c) => c.status === 'resolved').length;
    const active = total - resolved;
    const overdue = cases.filter((c) => c.status !== 'resolved' && c.slaDeadlineMs < now).length;
    const compliantCount = cases.filter(
      (c) =>
        (c.status === 'resolved' && (c.resolvedAtMs ?? now) <= c.slaDeadlineMs) ||
        (c.status !== 'resolved' && c.slaDeadlineMs >= now),
    ).length;
    const complianceRate = total > 0 ? Math.round((compliantCount / total) * 100) : 100;
    return { total, active, resolved, overdue, complianceRate };
  }, [cases]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cases) {
      map.set(c.category, (map.get(c.category) || 0) + 1);
    }
    return Array.from(map.entries()).map(([cat, count]) => ({
      name: CATEGORY_LABELS[cat as CaseCategory]?.[lang] || cat,
      count,
    }));
  }, [cases, lang]);

  const byArea = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cases) {
      map.set(c.area, (map.get(c.area) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([area, count]) => ({ area, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [cases]);

  const trendData = useMemo(() => {
    const buckets: Record<string, { label: string; intake: number; resolved: number }> = {
      'D-3': { label: isRtl ? 'قبل 3 أيام' : 'Day -3', intake: 0, resolved: 0 },
      'D-2': { label: isRtl ? 'قبل يومين' : 'Day -2', intake: 0, resolved: 0 },
      'D-1': { label: isRtl ? 'أمس' : 'Yesterday', intake: 0, resolved: 0 },
      'D-0': { label: isRtl ? 'اليوم' : 'Today', intake: 0, resolved: 0 },
    };
    const now = Date.now();
    const dayMs = 24 * 3600 * 1000;
    for (const c of cases) {
      const createdDiffDays = Math.floor((now - new Date(c.createdAt).getTime()) / dayMs);
      const key =
        createdDiffDays <= 0
          ? 'D-0'
          : createdDiffDays === 1
            ? 'D-1'
            : createdDiffDays === 2
              ? 'D-2'
              : 'D-3';
      buckets[key].intake += 1;
      if (c.status === 'resolved') buckets[key].resolved += 1;
    }
    return Object.values(buckets);
  }, [cases, isRtl]);

  const providerPerf = useMemo(() => {
    return providers.map((p) => {
      const assigned = cases.filter((c) => c.providerId === p.id);
      const resolved = assigned.filter((c) => c.status === 'resolved').length;
      const overdue = assigned.filter(
        (c) => c.status !== 'resolved' && c.slaDeadlineMs < Date.now(),
      ).length;
      const rate =
        assigned.length > 0
          ? Math.round(((assigned.length - overdue) / assigned.length) * 100)
          : 100;
      return {
        provider: p,
        total: assigned.length,
        resolved,
        overdue,
        slaRate: rate,
      };
    });
  }, [cases, providers]);

  const providerRisk = useMemo(() => computeProviderRiskIndex(cases), [cases]);
  const maxRiskScore = useMemo(
    () => Math.max(1, ...providerRisk.map((row) => row.weightedScore)),
    [providerRisk],
  );

  const filteredQueue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.caseRef.toLowerCase().includes(q) ||
        c.titleAr.toLowerCase().includes(q) ||
        c.titleEn.toLowerCase().includes(q) ||
        c.area.toLowerCase().includes(q) ||
        (c.providerNameEn || '').toLowerCase().includes(q) ||
        (c.providerNameAr || '').toLowerCase().includes(q)
      );
    });
  }, [cases, search, categoryFilter, statusFilter]);

  const atRiskCases = useMemo(() => {
    const now = Date.now();
    return cases
      .filter(
        (c) =>
          c.status !== 'resolved' &&
          (c.status === 'escalated' || c.slaDeadlineMs < now + 2 * 3600 * 1000),
      )
      .sort((a, b) => a.slaDeadlineMs - b.slaDeadlineMs);
  }, [cases]);

  async function handleDetectPatterns() {
    if (cases.length === 0) {
      onToast(isRtl ? 'لا توجد حالات لتحليلها بعد.' : 'No cases available for pattern analysis.', 'error');
      return;
    }
    setLoadingPatterns(true);
    try {
      const response = await fetch('/api/ai/patterns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: lang,
          cases: cases.slice(0, 40).map((c) => ({
            caseRef: c.caseRef,
            category: c.category,
            area: c.area,
            urgency: c.urgency,
            status: c.status,
            titleEn: c.titleEn,
            titleAr: c.titleAr,
            providerNameEn: c.providerNameEn || '',
          })),
        }),
      });
      const data = (await response.json()) as { patterns?: PatternInsight[]; message?: string };
      if (!response.ok) throw new Error(data.message || 'Pattern analysis failed.');
      setPatterns(data.patterns || []);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to analyze patterns.', 'error');
    } finally {
      setLoadingPatterns(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E0DAD0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0B1F3A] tracking-tight">{t.opsTitle}</h1>
          <p className="text-sm text-[#475569] mt-1">{t.opsSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={onSeedSampleData}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-[#D8D1C5] bg-white text-[#0B1F3A] hover:bg-[#F2EFE8] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5 text-[#0F766E]" />
            {seeding ? t.seedingBtn : t.seedSampleBtn}
          </button>
        </div>
      </div>

      {/* KPI Strip — Flat architectural grid with hairline dividers */}
      <section className="bg-white border border-[#E0DAD0] rounded-lg grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#EFECE4]">
        {[
          { label: t.kpiTotal, value: metrics.total, tone: 'text-[#0B1F3A]' },
          { label: t.kpiActive, value: metrics.active, tone: 'text-[#0F766E]' },
          { label: t.kpiResolved, value: metrics.resolved, tone: 'text-[#166534]' },
          { label: t.kpiOverdue, value: metrics.overdue, tone: metrics.overdue > 0 ? 'text-[#B91C1C]' : 'text-[#0B1F3A]' },
          { label: t.kpiCompliance, value: `${metrics.complianceRate}%`, tone: metrics.complianceRate < 80 ? 'text-[#B45309]' : 'text-[#0F766E]' },
        ].map((item) => (
          <div key={item.label} className="p-5 space-y-1">
            <p className="text-xs text-[#64748B]">{item.label}</p>
            <p className={`text-2xl font-semibold font-mono tabular-nums ${item.tone}`}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {/* Segmented Sub-navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EDE9E0] rounded-lg w-fit">
        {(
          [
            { id: 'overview', label: t.tabOverview },
            { id: 'cases', label: `${t.tabCases} (${cases.length})` },
            { id: 'escalations', label: `${t.tabEscalations} (${atRiskCases.length})` },
            { id: 'integrations', label: t.tabIntegrations },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-white text-[#0B1F3A] shadow-xs'
                : 'text-[#475569] hover:text-[#0B1F3A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Overview & Analytics */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By Category */}
            <div className="bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">{t.chartByCategory}</h2>
              {byCategory.length === 0 ? (
                <div className="h-56 flex items-center justify-center text-xs text-[#64748B]">
                  {t.emptyQueue}
                </div>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byCategory} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* By Area */}
            <div className="bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">{t.chartByArea}</h2>
              {byArea.length === 0 ? (
                <div className="h-56 flex items-center justify-center text-xs text-[#64748B]">
                  {t.emptyQueue}
                </div>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byArea} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis dataKey="area" type="category" width={120} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0F766E" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Trend Chart */}
            <div className="lg:col-span-7 bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">{t.chartTrend}</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="intake"
                      stroke="#0B1F3A"
                      fill="#0B1F3A"
                      fillOpacity={0.12}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="resolved"
                      stroke="#0F766E"
                      fill="#0F766E"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* AI Pattern Detection Panel */}
            <div className="lg:col-span-5 bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#0B1F3A]">{t.patternsTitle}</h2>
                <button
                  type="button"
                  disabled={loadingPatterns || cases.length === 0}
                  onClick={handleDetectPatterns}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#0F766E] text-white hover:bg-[#115E59] disabled:opacity-50 whitespace-nowrap"
                >
                  {loadingPatterns ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {loadingPatterns ? t.detectingPatternsBtn : t.detectPatternsBtn}
                </button>
              </div>

              {patterns.length === 0 ? (
                <p className="text-xs text-[#64748B] leading-relaxed py-8 text-center">
                  {t.patternsEmpty}
                </p>
              ) : (
                <div className="divide-y divide-[#EFECE4]">
                  {patterns.map((pat, idx) => (
                    <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0B1F3A]">{pat.title}</span>
                        <span
                          className={
                            pat.severity === 'high'
                              ? 'text-[#B91C1C] font-medium'
                              : pat.severity === 'medium'
                                ? 'text-[#B45309] font-medium'
                                : 'text-[#475569]'
                          }
                        >
                          {pat.severity}
                        </span>
                      </div>
                      <p className="text-[#475569] leading-relaxed">{pat.observation}</p>
                      <p className="text-[#0F766E]">{pat.suggestedAction}</p>
                      {pat.relatedCaseRefs?.length > 0 && (
                        <p className="font-mono text-[11px] text-[#64748B]">
                          {pat.relatedCaseRefs.join(' · ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Weighted Provider Risk Index */}
          <div className="bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#EFECE4]">
              <div>
                <h2 className="text-sm font-semibold text-[#0B1F3A]">
                  {isRtl ? 'مؤشر مخاطر مزودي الخدمة المرجّح' : 'Weighted Provider Risk Index'}
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5 font-mono tabular-nums">
                  {isRtl
                    ? 'مصعّد ×1 · قيد التحقق ×0.75 · نشط ×0.5 · مغلق ×0.25'
                    : 'escalated ×1 · under review ×0.75 · active ×0.5 · resolved ×0.25'}
                </p>
              </div>
              <span className="text-[11px] text-[#8C7A5B]">
                {isRtl ? 'أوزان تشغيلية محاكاة' : 'Simulated operational weights'}
              </span>
            </div>

            {providerRisk.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4 text-center">{t.emptyQueue}</p>
            ) : (
              <div className="space-y-3">
                {providerRisk.map((row) => {
                  const pct = Math.min(100, Math.round((row.weightedScore / maxRiskScore) * 100));
                  const barColor =
                    row.escalatedCount > 0 || row.overdueCount > 0
                      ? 'bg-[#B91C1C]'
                      : row.weightedScore >= 1.25
                        ? 'bg-[#B45309]'
                        : 'bg-[#0F766E]';
                  return (
                    <div key={row.providerKey} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="font-medium text-[#0B1F3A]">
                            {isRtl ? row.providerNameAr : row.providerNameEn}
                          </span>
                          <span className="text-[#64748B]"> · {row.area}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                          <span className="text-[#64748B]">
                            {row.totalReports} {isRtl ? 'بلاغ' : 'reports'}
                          </span>
                          {row.overdueCount > 0 && (
                            <span className="text-[#B91C1C] font-medium">
                              {row.overdueCount} {isRtl ? 'متأخر' : 'overdue'}
                            </span>
                          )}
                          <span className="font-semibold text-[#0B1F3A]">{row.weightedScore.toFixed(2)}</span>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-sm bg-[#EFECE4] overflow-hidden">
                        <div className={`h-full rounded-sm transition-all ${barColor}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Provider Performance Summary Table */}
          <div className="bg-white border border-[#E0DAD0] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E0D6]">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">{t.chartProviderPerf}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF8F4] text-[#475569] border-b border-[#E5E0D6]">
                  <tr>
                    <th className="text-start font-medium px-5 py-3">{isRtl ? 'مزود الخدمة (عينة)' : 'Provider (Sample)'}</th>
                    <th className="text-start font-medium px-4 py-3">{isRtl ? 'النطاق' : 'Area'}</th>
                    <th className="text-end font-medium px-4 py-3">{isRtl ? 'المسندة' : 'Assigned'}</th>
                    <th className="text-end font-medium px-4 py-3">{isRtl ? 'المغلقة' : 'Resolved'}</th>
                    <th className="text-end font-medium px-4 py-3">{isRtl ? 'متجاوزة SLA' : 'Overdue'}</th>
                    <th className="text-end font-medium px-5 py-3">{isRtl ? 'الالتزام' : 'On-Time'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {providerPerf.map((row) => (
                    <tr key={row.provider.id} className="hover:bg-[#FAF8F4]">
                      <td className="px-5 py-3 font-medium text-[#0B1F3A]">
                        {isRtl ? row.provider.nameAr : row.provider.nameEn}
                      </td>
                      <td className="px-4 py-3 text-[#475569]">{row.provider.primaryArea}</td>
                      <td className="px-4 py-3 text-end font-mono tabular-nums">{row.total}</td>
                      <td className="px-4 py-3 text-end font-mono tabular-nums text-[#166534]">{row.resolved}</td>
                      <td className={`px-4 py-3 text-end font-mono tabular-nums ${row.overdue > 0 ? 'text-[#B91C1C] font-medium' : 'text-[#64748B]'}`}>
                        {row.overdue}
                      </td>
                      <td className="px-5 py-3 text-end font-mono tabular-nums font-medium text-[#0B1F3A]">
                        {row.slaRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Searchable Case Queue */}
      {tab === 'cases' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchCasesPlaceholder}
                className="w-full h-10 ps-9 pe-3 text-xs border border-[#D8D1C5] rounded-md bg-white focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | CaseCategory)}
              className="h-10 px-3 text-xs border border-[#D8D1C5] rounded-md bg-white text-[#0B1F3A]"
            >
              <option value="all">{t.allCategories}</option>
              {(Object.keys(CATEGORY_LABELS) as CaseCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat][lang]}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | CaseStatus)}
              className="h-10 px-3 text-xs border border-[#D8D1C5] rounded-md bg-white text-[#0B1F3A]"
            >
              <option value="all">{t.allStatuses}</option>
              {(Object.keys(STATUS_LABELS) as CaseStatus[]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st][lang]}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-[#E0DAD0] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF8F4] text-[#475569] border-b border-[#E5E0D6]">
                  <tr>
                    <th className="text-start font-medium px-4 py-3">{isRtl ? 'المرجع' : 'Ref'}</th>
                    <th className="text-start font-medium px-4 py-3">{isRtl ? 'العنوان' : 'Summary'}</th>
                    <th className="text-start font-medium px-4 py-3">{isRtl ? 'الفئة' : 'Category'}</th>
                    <th className="text-start font-medium px-4 py-3">{isRtl ? 'الموقع' : 'Area'}</th>
                    <th className="text-start font-medium px-4 py-3">{isRtl ? 'الأولوية' : 'Priority'}</th>
                    <th className="text-start font-medium px-4 py-3">{isRtl ? 'الحالة' : 'Status'}</th>
                    <th className="text-end font-medium px-4 py-3">{isRtl ? 'المهلة' : 'SLA'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {filteredQueue.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                        {t.emptyQueue}
                      </td>
                    </tr>
                  ) : (
                    filteredQueue.map((c) => {
                      const sla = formatTimeRemaining(c.slaDeadlineMs, lang);
                      return (
                        <tr
                          key={c.id}
                          onClick={() => onOpenCase(c)}
                          className="hover:bg-[#FAF8F4] cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3 font-mono font-medium text-[#0B1F3A] tabular-nums whitespace-nowrap">
                            {c.caseRef}
                          </td>
                          <td className="px-4 py-3 text-[#0B1F3A] max-w-xs truncate" dir="auto">
                            {isRtl ? c.titleAr : c.titleEn}
                          </td>
                          <td className="px-4 py-3 text-[#475569] whitespace-nowrap">
                            {CATEGORY_LABELS[c.category][lang]}
                          </td>
                          <td className="px-4 py-3 text-[#475569] whitespace-nowrap">{c.area}</td>
                          <td
                            className={`px-4 py-3 whitespace-nowrap ${
                              c.urgency === 'critical' || c.urgency === 'high'
                                ? 'text-[#B91C1C] font-medium'
                                : 'text-[#475569]'
                            }`}
                          >
                            {URGENCY_LABELS[c.urgency][lang]}
                          </td>
                          <td
                            className={`px-4 py-3 whitespace-nowrap font-medium ${
                              c.status === 'resolved'
                                ? 'text-[#166534]'
                                : c.status === 'escalated'
                                  ? 'text-[#B91C1C]'
                                  : 'text-[#0F766E]'
                            }`}
                          >
                            {STATUS_LABELS[c.status][lang]}
                          </td>
                          <td
                            className={`px-4 py-3 text-end font-mono tabular-nums whitespace-nowrap ${
                              c.status === 'resolved'
                                ? 'text-[#64748B]'
                                : sla.isOverdue
                                  ? 'text-[#B91C1C] font-medium'
                                  : sla.isWarning
                                    ? 'text-[#B45309]'
                                    : 'text-[#475569]'
                            }`}
                          >
                            {c.status === 'resolved' ? 'Closed' : sla.label}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Configurable Escalation Engine */}
      {tab === 'escalations' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">
                {isRtl ? 'الحالات المتجاوزة أو القريبة من المهلة' : 'At-Risk & Escalated Cases'}
              </h2>
              <span className="text-xs font-mono text-[#64748B] tabular-nums">
                {atRiskCases.length}
              </span>
            </div>

            {atRiskCases.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4">
                {isRtl
                  ? 'لا توجد حالات متجاوزة للمهلة حالياً.'
                  : 'No cases are currently overdue or escalated.'}
              </p>
            ) : (
              <div className="divide-y divide-[#EFECE4]">
                {atRiskCases.map((c) => {
                  const sla = formatTimeRemaining(c.slaDeadlineMs, lang);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onOpenCase(c)}
                      className="w-full text-start py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F4] px-2 rounded"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 text-xs">
                          <AlertTriangle className={`w-3.5 h-3.5 ${sla.isOverdue || c.status === 'escalated' ? 'text-[#B91C1C]' : 'text-[#B45309]'}`} />
                          <span className="font-mono font-medium text-[#0B1F3A]">{c.caseRef}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#475569]">{STATUS_LABELS[c.status][lang]}</span>
                        </div>
                        <p className="text-sm font-medium text-[#0B1F3A]" dir="auto">
                          {isRtl ? c.titleAr : c.titleEn}
                        </p>
                      </div>
                      <span className={`text-xs font-mono tabular-nums ${sla.isOverdue ? 'text-[#B91C1C] font-semibold' : 'text-[#B45309]'}`}>
                        {sla.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0B1F3A]">
                {isRtl ? 'سياسات التصعيد القابلة للتهيئة (محاكاة)' : 'Configurable Escalation Policies (Simulated)'}
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                {isRtl
                  ? 'لا تمثل هذه القواعد إجراءات رسمية أو قانونية، وهي مخصصة لتهيئة التنبيهات الداخلية فقط.'
                  : 'Internal workflow thresholds only — not official government or legal escalation procedures.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {policies.map((pol) => (
                <div key={pol.id} className="border border-[#E5E0D6] rounded-md p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0B1F3A]">
                      {isRtl ? pol.nameAr : pol.nameEn}
                    </span>
                    <span className="text-[#64748B]">{URGENCY_LABELS[pol.urgency][lang]}</span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {isRtl ? pol.actionLabelAr : pol.actionLabelEn}
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F1EDE5] text-xs">
                    <label className="space-y-1">
                      <span className="text-[#64748B] block">{isRtl ? 'تحذير %' : 'Warn %'}</span>
                      <input
                        type="number"
                        min={10}
                        max={99}
                        value={pol.warnAtPercent}
                        onChange={(e) => {
                          const updated = { ...pol, warnAtPercent: Number(e.target.value) || 75 };
                          onUpdatePolicy(updated);
                          void saveEscalationPolicyLocal(updated);
                        }}
                        className="w-full h-8 px-2 font-mono tabular-nums border border-[#D8D1C5] rounded bg-[#FCFBF9]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[#64748B] block">{isRtl ? 'مستوى 1 (س)' : 'L1 (hrs)'}</span>
                      <input
                        type="number"
                        min={0.5}
                        max={72}
                        step={0.5}
                        value={pol.level1AfterHoursOverdue}
                        onChange={(e) => {
                          const updated = {
                            ...pol,
                            level1AfterHoursOverdue: Number(e.target.value) || 1,
                          };
                          onUpdatePolicy(updated);
                          void saveEscalationPolicyLocal(updated);
                        }}
                        className="w-full h-8 px-2 font-mono tabular-nums border border-[#D8D1C5] rounded bg-[#FCFBF9]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[#64748B] block">{isRtl ? 'مستوى 2 (س)' : 'L2 (hrs)'}</span>
                      <input
                        type="number"
                        min={1}
                        max={168}
                        step={1}
                        value={pol.level2AfterHoursOverdue}
                        onChange={(e) => {
                          const updated = {
                            ...pol,
                            level2AfterHoursOverdue: Number(e.target.value) || 3,
                          };
                          onUpdatePolicy(updated);
                          void saveEscalationPolicyLocal(updated);
                        }}
                        className="w-full h-8 px-2 font-mono tabular-nums border border-[#D8D1C5] rounded bg-[#FCFBF9]"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Ecosystem Readiness (Proposed Integrations + Multilingual Roadmap) */}
      {tab === 'integrations' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PROPOSED_INTEGRATIONS.map((intItem) => (
              <div key={intItem.id} className="bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Link2 className="w-4 h-4 text-[#0F766E]" />
                  <span className="text-[11px] font-medium text-[#8C7A5B]">
                    {isRtl ? intItem.statusAr : intItem.statusEn}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#0B1F3A]">
                    {isRtl ? intItem.nameAr : intItem.nameEn}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">{intItem.channelType}</p>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {isRtl ? intItem.descriptionAr : intItem.descriptionEn}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E0DAD0] rounded-lg p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0B1F3A]">
              <Globe className="w-4 h-4 text-[#0F766E]" />
              <span>
                {isRtl ? 'بنية التعدد اللغوي القابلة للتوسع' : 'Expandable Multilingual Architecture'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 pt-1">
              {MULTILINGUAL_ROADMAP.map((m) => (
                <div
                  key={m.code}
                  className="px-3 py-2.5 rounded-md border border-[#E5E0D6] bg-[#FCFBF9] flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-[#0B1F3A]">{m.label}</span>
                  <span className={m.active ? 'text-[#0F766E]' : 'text-[#94A3B8]'}>
                    {m.active ? (isRtl ? 'مفعّل' : 'Active') : (isRtl ? 'قابل للتوسع' : 'Ready')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
