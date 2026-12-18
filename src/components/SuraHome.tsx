import { useMemo } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Building2,
  ClipboardList,
  Globe,
  Layers,
  MoonStar,
} from 'lucide-react';
import {
  GLOBAL_COPY,
  GLOBAL_LANGUAGES,
  getLangMeta,
  type AppLanguage,
} from '@/src/lib/globalLanguages';
import { HARAM_DAWN_HERO_IMAGE } from '@/src/lib/sampleData';
import type { OperationalCase, WorkspaceRole } from '@/src/types/sura';

interface SuraHomeProps {
  appLang: AppLanguage;
  cases: OperationalCase[];
  onChangeLanguage: (next: AppLanguage) => void;
  onEnterCore: (role: WorkspaceRole) => void;
  onEnterEcosystem: (tab: 'model1' | 'model2' | 'comparison') => void;
}

export function SuraHome({
  appLang,
  cases,
  onChangeLanguage,
  onEnterCore,
  onEnterEcosystem,
}: SuraHomeProps) {
  const copy = GLOBAL_COPY[appLang];
  const meta = getLangMeta(appLang);
  const isRtl = meta.dir === 'rtl';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const stats = useMemo(() => {
    const now = Date.now();
    const total = cases.length;
    const resolved = cases.filter((c) => c.status === 'resolved').length;
    const active = total - resolved;
    const compliant = cases.filter(
      (c) =>
        (c.status === 'resolved' && (c.resolvedAtMs ?? now) <= c.slaDeadlineMs) ||
        (c.status !== 'resolved' && c.slaDeadlineMs >= now),
    ).length;
    const slaRate = total > 0 ? Math.round((compliant / total) * 100) : 100;
    return { total, active, resolved, slaRate };
  }, [cases]);

  const pillars = [
    {
      title: copy.pillar1Title,
      desc: copy.pillar1Desc,
      icon: ClipboardList,
      accent: 'text-[#0F766E]',
      action: () => onEnterCore('pilgrim'),
    },
    {
      title: copy.pillar2Title,
      desc: copy.pillar2Desc,
      icon: Activity,
      accent: 'text-[#0B1F3A]',
      action: () => onEnterCore('operator'),
    },
    {
      title: copy.pillar3Title,
      desc: copy.pillar3Desc,
      icon: Building2,
      accent: 'text-[#8C6D2E]',
      action: () => onEnterCore('provider'),
    },
    {
      title: copy.pillar4Title,
      desc: copy.pillar4Desc,
      icon: Layers,
      accent: 'text-[#0F766E]',
      action: () => onEnterEcosystem('model1'),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Reverent Al-Masjid al-Haram Hero Banner */}
      <section className="relative rounded-xl overflow-hidden bg-[#071426] text-white min-h-[420px] md:min-h-[480px] flex items-end">
        <img
          src={HARAM_DAWN_HERO_IMAGE}
          alt="Al-Masjid al-Haram and the Kaaba in Makkah at serene dawn"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Graceful directional scrim leaving the Kaaba luminous and open */}
        <div
          className={`absolute inset-0 ${
            isRtl
              ? 'bg-gradient-to-l from-[#061224]/92 via-[#07182E]/72 to-[#071426]/22'
              : 'bg-gradient-to-r from-[#061224]/92 via-[#07182E]/72 to-[#071426]/22'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061224]/85 via-transparent to-[#061224]/25" />

        <div className="relative z-10 w-full p-7 sm:p-10 md:p-12 lg:p-14">
          <div className="max-w-2xl space-y-5">
            {/* Subtle Islamic spiritual crest */}
            <div className="inline-flex items-center gap-2.5 text-[#E8D5A8]">
              <MoonStar className="w-4 h-4 shrink-0" />
              <span className="text-sm font-medium tracking-wide">{copy.heroBismillah}</span>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#99F6E4] tracking-wide">
                {copy.heroEyebrow}
              </p>
              <h1
                className="text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold leading-[1.2] tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                {copy.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-[#E2E8F0] leading-relaxed max-w-xl">
                {copy.heroSubtitle}
              </p>
            </div>

            {/* Direct CTA actions — Zero login wall */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onEnterCore('pilgrim')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#C9A96E] hover:bg-[#B89658] text-[#071426] text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <ClipboardList className="w-4 h-4" />
                <span>{copy.ctaReport}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onEnterCore('operator')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-white/12 hover:bg-white/22 backdrop-blur-sm border border-white/25 text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Activity className="w-4 h-4 text-[#99F6E4]" />
                <span>{copy.ctaOps}</span>
              </button>

              <button
                type="button"
                onClick={() => onEnterCore('provider')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-md bg-transparent hover:bg-white/10 border border-white/20 text-[#F1F5F9] text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Building2 className="w-4 h-4 text-[#E8D5A8]" />
                <span>{copy.ctaProvider}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Live Operational Pulse Strip */}
      <section className="space-y-2.5">
        <p className="text-xs font-medium text-[#64748B]">{copy.statsTitle}</p>
        <div className="bg-white border border-[#E0DAD0] rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#EFECE4]">
          {[
            { label: copy.statTotal, value: stats.total, tone: 'text-[#0B1F3A]' },
            { label: copy.statActive, value: stats.active, tone: 'text-[#0F766E]' },
            { label: copy.statResolved, value: stats.resolved, tone: 'text-[#166534]' },
            { label: copy.statSla, value: `${stats.slaRate}%`, tone: 'text-[#8C6D2E]' },
          ].map((item) => (
            <div key={item.label} className="px-6 py-5 space-y-1">
              <p className="text-xs text-[#64748B]">{item.label}</p>
              <p className={`text-2xl font-semibold font-mono tabular-nums ${item.tone}`}>
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Workspace Entry Pillars */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#0B1F3A]">{copy.pillarsTitle}</h2>
          <button
            type="button"
            onClick={() => onEnterEcosystem('comparison')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] hover:underline"
          >
            <span>{copy.ctaEcosystem}</span>
            <ArrowIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <button
                key={pillar.title}
                type="button"
                onClick={pillar.action}
                className="text-start bg-white border border-[#E0DAD0] hover:border-[#0F766E] rounded-lg p-6 flex flex-col justify-between gap-5 transition-colors group"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-md bg-[#F7F5F0] border border-[#E5E0D6] flex items-center justify-center">
                    <Icon className={`w-5 h-5 ${pillar.accent}`} />
                  </div>
                  <h3 className="text-base font-semibold text-[#0B1F3A]">{pillar.title}</h3>
                  <p className="text-xs text-[#475569] leading-relaxed">{pillar.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] group-hover:gap-2 transition-all">
                  <span>{isRtl ? 'دخول مباشر' : 'Open workspace'}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Direct 6-Language Switcher Strip */}
      <section className="bg-white border border-[#E0DAD0] rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0B1F3A]">
              <Globe className="w-4 h-4 text-[#0F766E]" />
              <span>{copy.languagesTitle}</span>
            </div>
            <p className="text-xs text-[#64748B]">{copy.languagesSubtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {GLOBAL_LANGUAGES.map((item) => {
            const active = appLang === item.code;
            return (
              <button
                key={item.code}
                type="button"
                dir={item.dir}
                onClick={() => onChangeLanguage(item.code)}
                className={`px-3.5 py-2.5 rounded-md border text-xs font-medium transition-colors flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white'
                    : 'bg-[#FCFBF9] border-[#E0DAD0] text-[#0B1F3A] hover:border-[#0F766E]'
                }`}
              >
                <span className="truncate">{item.nativeLabel}</span>
                <span
                  className={`font-mono text-[11px] shrink-0 ${
                    active ? 'text-[#99F6E4]' : 'text-[#8C7A5B]'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
