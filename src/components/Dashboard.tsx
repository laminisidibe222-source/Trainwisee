import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Dumbbell,
  Flame,
  Plus,
  RefreshCw,
  Check,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import { getDashboard, startCheckout, type DashboardData, type SavedBlueprint, type User } from '../lib/api';
import { planText, useI18n, type TKey } from '../i18n';
import { Shell } from './dash/Shell';
import { ShareDonut } from './dash/ShareDonut';
import { dayVolumes } from './dash/planView';
import { C } from './dash/theme';
import { PLANS, isPlanId, money, planAmount, type PlanId } from '../lib/plans';
import type { Plan } from '../types/blueprint';

/**
 * Signed-in home, rebuilt from the banking-dashboard reference: one white app
 * frame with a top nav, a wide "current programme" card beside a dark goal card,
 * four metric cards, then recent sessions and the macro ring.
 */

type Action = 'dashboard' | 'plans' | 'new';

const Card = ({
  children,
  className = '',
  dark = false,
}: {
  children: React.ReactNode;
  className?: string;
  dark?: boolean;
}) => (
  <section
    className={`rounded-2xl p-4 sm:p-5 ${dark ? 'text-white' : 'bg-white'} ${className}`}
    style={
      dark
        ? { background: C.panel, boxShadow: '0 20px 40px -34px rgba(16,32,26,0.9)' }
        : { boxShadow: '0 14px 30px -30px rgba(16,32,26,0.55)', border: `1px solid ${C.line}` }
    }
  >
    {children}
  </section>
);

const Label = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A9299]">{children}</p>
);

export const Dashboard = ({
  user,
  onOpenPlan,
  onOpenPlanId,
  onNew,
  onOpenPlans,
  onHome,
  onLogout,
}: {
  user: User;
  onOpenPlan: (plan: SavedBlueprint) => void;
  onOpenPlanId?: (id: number) => void;
  onNew: () => void;
  onOpenPlans: () => void;
  onHome: () => void;
  onLogout: () => void;
}) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<{ raw: string | null } | null>(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(false);
  const [choice, setChoice] = useState<PlanId>('pro');
  const [query, setQuery] = useState('');
  const { t, tError, lang } = useI18n();
  const pt = (text: string) => planText(lang, text);

  const load = useCallback(() => {
    setError(null);
    setData(null);
    getDashboard()
      .then(setData)
      .catch((err) => setError({ raw: err instanceof Error ? err.message : null }));
  }, []);

  useEffect(load, [load]);

  const latest = data?.latest ?? null;
  const plan: Plan | null = latest?.plan ?? null;
  const goal = latest?.profile?.goal;
  const firstName = user.name?.split(' ')[0] || '';
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const rawDate = new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const today = rawDate.charAt(0).toUpperCase() + rawDate.slice(1);

  const goalLabel = t(goal ? (`goal.${goal}` as TKey) : 'goal.none');
  const weeksIn = latest
    ? Math.min(12, Math.max(1, Math.ceil((Date.now() - new Date(latest.createdAt).getTime()) / (7 * 86_400_000))))
    : 1;

  const days = useMemo(() => (plan ? dayVolumes(plan) : []), [plan]);
  const volumes = useMemo(() => days.map((d) => ({ ...d, volume: d.total * 22 })), [days]);
  const weeklyVolume = volumes.reduce((a, d) => a + d.volume, 0);
  const sessionsPerWeek = plan?.trainingPlan.frequency ?? days.length;
  const nextBlock = plan?.roadmap?.[Math.min(3, Math.floor((weeksIn - 1) / 3))];

  const sub = data?.subscription ?? null;
  const activePlan = sub?.status === 'active' && isPlanId(sub.plan) ? sub.plan : null;

  useEffect(() => {
    if (activePlan) setChoice(activePlan);
  }, [activePlan]);

  const openLatest = useCallback(() => {
    if (!latest || !plan) return;
    onOpenPlan({ id: latest.id, createdAt: latest.createdAt, modelVersion: latest.modelVersion, plan });
  }, [latest, plan, onOpenPlan]);

  const checkout = async (id: PlanId) => {
    setPayError(false);
    setPaying(true);
    const res = await startCheckout(id);
    setPaying(false);
    if (res.url) window.location.href = res.url;
    else setPayError(true);
  };

  const navigate = (action: Action) => {
    if (action === 'dashboard') onHome();
    else if (action === 'plans') onOpenPlans();
    else onNew();
  };

  const loading = !data && !error;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Shell
        user={user}
        active="dashboard"
        onNavigate={navigate}
        onLogout={onLogout}
        planSummary={plan ? { split: pt(plan.trainingPlan.split), goal: goalLabel, kcal: plan.nutritionPlan.kcal, week: weeksIn } : null}
      >
        {/* greeting */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[22px] font-extrabold tracking-tight sm:text-[26px]" style={{ color: C.ink }}>
              {plan
                ? t('dash.greeting1', { name: firstName }) + ' ' + t('dash.greeting2', { week: weeksIn })
                : t('dash.greetingEmpty1', { name: firstName })}
            </h1>
            <p className="mt-0.5 text-[12px] text-[#8A9299]">{today}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={load}
              aria-label={t('dash.refresh')}
              className="grid h-9 w-9 place-items-center rounded-full border border-black/[0.08] bg-white text-[#8A9299] hover:text-[#20302B]"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={onNew}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[12px] font-bold text-white"
              style={{ background: C.green }}
            >
              <Plus size={14} /> {t('nav.newPlan')}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[12px] text-rose-700">
            <p className="font-semibold">{t('dash.errorTitle')}</p>
            <p className="mt-0.5 text-rose-600/80">{tError(error.raw ?? '')}</p>
          </div>
        )}

        {loading && (
          <div className="mt-4 space-y-3">
            <div className="grid gap-3 lg:grid-cols-[1.45fr_1fr]">
              <div className="h-[190px] animate-pulse rounded-2xl bg-[#F3F5F3]" />
              <div className="h-[190px] animate-pulse rounded-2xl bg-[#EDF2EE]" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[104px] animate-pulse rounded-2xl bg-[#F3F5F3]" />
              ))}
            </div>
          </div>
        )}

        {data && !plan && (
          <Card className="mt-4 !p-0 overflow-hidden">
            <div className="grid gap-0 sm:grid-cols-[1.25fr_1fr]">
              <div className="p-6">
                <Label>{t('dash.greetingEmpty2')}</Label>
                <h2 className="mt-2 font-display text-[22px] font-extrabold leading-tight" style={{ color: C.ink }}>
                  {t('dash.subEmpty')}
                </h2>
                <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-[#6B7A74]">{t('landing.hero.sub')}</p>
                <button
                  onClick={onNew}
                  className="mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[12.5px] font-bold text-white"
                  style={{ background: C.green }}
                >
                  <Sparkles size={14} /> {t('landing.hero.cta')}
                </button>
              </div>
              <div className="relative hidden overflow-hidden sm:block" style={{ background: C.panel }}>
                <svg className="absolute inset-0 h-full w-full opacity-25" viewBox="0 0 200 200" aria-hidden>
                  <circle cx="100" cy="100" r="66" fill="none" stroke="#B6FF3C" strokeOpacity="0.35" />
                  <circle cx="100" cy="100" r="44" fill="none" stroke="#B6FF3C" strokeOpacity="0.2" />
                  <circle cx="150" cy="60" r="10" fill="#B6FF3C" />
                </svg>
              </div>
            </div>
          </Card>
        )}

        {data && plan && (
          <div className="mt-4 space-y-3">
            {/* row 1 */}
            <div className="grid gap-3 lg:grid-cols-[1.45fr_1fr]">
              <Card>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Label>{t('dash.account')}</Label>
                    <h2 className="mt-1 truncate font-display text-[18px] font-extrabold" style={{ color: C.ink }}>
                      {pt(plan.trainingPlan.split)}
                    </h2>
                    <p className="mt-0.5 text-[11.5px] text-[#8A9299]">
                      {pt(plan.trainingPlan.progression)}
                    </p>
                  </div>
                  <div className="text-right">
                    <Label>{t('dash.kcal')}</Label>
                    <p className="font-display text-[26px] font-extrabold leading-none tabular-nums" style={{ color: C.ink }}>
                      {plan.nutritionPlan.kcal.toLocaleString(locale)}
                      <span className="ml-1 text-[11px] font-semibold text-[#8A9299]">kcal</span>
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[#6B7A74]">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={12} /> {t('dash.weekOf', { n: weeksIn })}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Dumbbell size={12} /> {sessionsPerWeek} {t('dash.perWeek')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Target size={12} /> {goalLabel}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={openLatest}
                    className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-[12px] font-bold text-white"
                    style={{ background: C.green }}
                  >
                    {t('dash.openFull')} <ArrowRight size={13} />
                  </button>
                  <button
                    onClick={onNew}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.08] px-4 py-2.5 text-[12px] font-semibold text-[#20302B] hover:bg-black/[0.03]"
                  >
                    {t('dash.newProgram')}
                  </button>
                </div>
              </Card>

              {/* dark goal card */}
              <Card dark>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/55">{t('dash.goalCard')}</p>
                    <h2 className="mt-1 font-display text-[17px] font-extrabold">{goalLabel}</h2>
                  </div>
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15">
                    <Target size={16} className="text-[#B6FF3C]" />
                  </span>
                </div>

                <p className="mt-2 text-[11.5px] leading-relaxed text-white/70">
                  {nextBlock ? `${pt(nextBlock.weeks)} — ${pt(nextBlock.milestone)}` : t('dash.roadmapSub')}
                </p>

                <div className="mt-3 flex items-center gap-3">
                  <div className="flex-1">
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                      <div className="h-full rounded-full bg-[#B6FF3C]" style={{ width: `${Math.round((weeksIn / 12) * 100)}%` }} />
                    </div>
                    <p className="mt-1 text-[10px] text-white/50">{t('dash.of12')}</p>
                  </div>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[10.5px] font-extrabold" style={{ color: C.green }}>
                    {weeksIn}/12
                  </span>
                </div>

                <button
                  onClick={openLatest}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-[11.5px] font-bold"
                  style={{ color: C.greenDark }}
                >
                  {t('dash.roadmapCta')} <ChevronRight size={13} />
                </button>
              </Card>
            </div>

            {/* row 2 — four metrics */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: CalendarDays,
                  label: t('dash.sessions'),
                  value: String(sessionsPerWeek),
                  unit: t('dash.perWeek'),
                  sub: pt(plan.trainingPlan.split),
                },
                {
                  icon: Flame,
                  label: t('dash.metricVolume'),
                  value: Math.round(weeklyVolume).toLocaleString(locale),
                  unit: 'kg',
                  sub: t('dash.workingSets', { n: days.reduce((a, d) => a + d.total, 0) }),
                },
                {
                  icon: Timer,
                  label: t('dash.kcal'),
                  value: plan.nutritionPlan.kcal.toLocaleString(locale),
                  unit: 'kcal',
                  sub: t('dash.tile.kcalSub', { bmr: plan.nutritionPlan.bmr, tdee: plan.nutritionPlan.tdee }),
                },
                {
                  icon: Dumbbell,
                  label: t('dash.protein'),
                  value: String(plan.nutritionPlan.proteinG),
                  unit: 'g',
                  sub: t('dash.tile.proteinSub', {
                    pct: Math.round(((plan.nutritionPlan.proteinG * 4) / Math.max(1, plan.nutritionPlan.kcal)) * 100),
                  }),
                },
              ].map(({ icon: Icon, label, value, unit, sub }, index) => (
                <Card key={label} className="!p-4">
                  <div className="flex items-start justify-between">
                    <Label>{label}</Label>
                    <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: index % 2 ? C.mint : '#F3F6F1', color: C.green }}>
                      <Icon size={15} />
                    </span>
                  </div>
                  <p className="mt-2 font-display text-[24px] font-extrabold leading-none tabular-nums" style={{ color: C.ink }}>
                    {value}
                    <span className="ml-1 text-[11px] font-semibold text-[#8A9299]">{unit}</span>
                  </p>
                  <p className="mt-1.5 truncate text-[10.5px] text-[#8A9299]" title={sub}>{sub}</p>
                </Card>
              ))}
            </div>

            {/* row 3 — sessions + macros */}
            <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
              <Card className="!p-0">
                <div className="flex items-center justify-between px-4 pb-2 pt-4 sm:px-5">
                  <h2 className="text-[13.5px] font-bold" style={{ color: C.ink }}>{t('dash.recentSessions')}</h2>
                  <button onClick={openLatest} aria-label={t('dash.openFull')} className="grid h-8 w-8 place-items-center rounded-lg text-white" style={{ background: C.green }}>
                    <ArrowRight size={14} />
                  </button>
                </div>

                <div className="hidden grid-cols-[64px_1.4fr_1fr_70px_70px_20px] gap-2 px-4 pb-1.5 pt-2 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[#A7B2AD] sm:grid sm:px-5">
                  <span>{t('dash.day')}</span>
                  <span>{t('dash.focus')}</span>
                  <span>{t('dash.badge')}</span>
                  <span className="text-right">{t('dash.sets')}</span>
                  <span className="text-right">{t('dash.minutes')}</span>
                  <span />
                </div>

                <ul>
                  {volumes.map((day, index) => {
                    const badge = index % 3 === 0
                      ? { label: t('dash.badgePush'), bg: 'rgba(29,106,82,0.10)', color: C.green }
                      : index % 3 === 1
                        ? { label: t('dash.badgePull'), bg: 'rgba(132,204,22,0.16)', color: '#4D7C0F' }
                        : { label: t('dash.badgeLegs'), bg: 'rgba(245,165,36,0.16)', color: '#96631A' };
                    return (
                      <li
                        key={`${day.day}-${index}`}
                        className="grid grid-cols-[1fr_auto] items-center gap-2 border-t border-black/[0.05] px-4 py-2.5 sm:grid-cols-[64px_1.4fr_1fr_70px_70px_20px] sm:px-5"
                      >
                        <span className="text-[11.5px] font-bold" style={{ color: C.ink }}>{pt(day.day)}</span>
                        <span className="truncate text-[11.5px] text-[#6B7A74]">{pt(day.focus)}</span>
                        <span className="col-span-2 sm:col-span-1">
                          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold" style={{ background: badge.bg, color: badge.color }}>
                            {badge.label}
                          </span>
                        </span>
                        <span className="hidden text-right text-[11px] tabular-nums text-[#6B7A74] sm:block">{day.total}</span>
                        <span className="hidden text-right text-[11px] tabular-nums text-[#6B7A74] sm:block">{day.minutes}</span>
                        <button onClick={openLatest} aria-label={t('dash.openFull')} className="hidden text-[#B6C0BB] hover:text-[#20302B] sm:block">
                          <ChevronRight size={14} />
                        </button>
                        <span className="col-span-2 flex gap-3 text-[10px] text-[#8A9299] sm:hidden">
                          <span>{day.total} {t('dash.sets')}</span>
                          <span>{day.minutes} {t('dash.minutes')}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <button
                  onClick={openLatest}
                  className="flex w-full items-center justify-center gap-1.5 border-t border-black/[0.05] py-2.5 text-[11.5px] font-bold"
                  style={{ color: C.green }}
                >
                  {t('dash.seeMore')} <ArrowRight size={13} />
                </button>
              </Card>

              <Card>
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-[13.5px] font-bold" style={{ color: C.ink }}>{t('dash.macroSplit')}</h2>
                    <p className="mt-0.5 text-[10.5px] text-[#8A9299]">{t('dash.tile.proteinSub', {
                      pct: Math.round(((plan.nutritionPlan.proteinG * 4) / Math.max(1, plan.nutritionPlan.kcal)) * 100),
                    })}</p>
                  </div>
                  <button onClick={openLatest} aria-label={t('dash.openFull')} className="grid h-8 w-8 place-items-center rounded-lg text-white" style={{ background: C.green }}>
                    <ArrowRight size={14} />
                  </button>
                </div>

                <div className="mt-2">
                  <ShareDonut
                    proteinG={plan.nutritionPlan.proteinG}
                    carbsG={plan.nutritionPlan.carbsG}
                    fatG={plan.nutritionPlan.fatG}
                    kcal={plan.nutritionPlan.kcal}
                  />
                </div>

                <div className="mt-2 border-t border-black/[0.06] pt-2">
                  <button onClick={onOpenPlans} className="flex w-full items-center justify-between text-[11px] font-semibold" style={{ color: C.ink }}>
                    <span>{activePlan ? `${t('dash.plan')} ${activePlan}` : t('dash.forfaitFree')}</span>
                    <ArrowUpRight size={13} style={{ color: C.green }} />
                  </button>
                </div>
              </Card>
            </div>

            {data.recent.length > 0 && (
              <Card>
                <div className="flex items-center justify-between">
                  <h2 className="text-[13.5px] font-bold" style={{ color: C.ink }}>{t('dash.otherBlueprints')}</h2>
                  <button onClick={onOpenPlans} className="text-[11px] font-bold" style={{ color: C.green }}>
                    {t('dash.allPlans')}
                  </button>
                </div>
                <ul className="mt-2 divide-y divide-black/[0.05]">
                  {data.recent.slice(0, 3).map((item) => (
                    <li key={item.id}>
                      <button
                        onClick={() => onOpenPlanId?.(item.id)}
                        className="flex w-full items-center justify-between gap-3 py-2 text-left"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[12px] font-semibold" style={{ color: C.ink }}>
                            {t(item.goal ? (`goal.${item.goal}` as TKey) : 'goal.none')}
                          </span>
                          <span className="block text-[10.5px] text-[#8A9299]">
                            {new Date(item.createdAt).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </span>
                        <ChevronRight size={14} style={{ color: C.muted }} />
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {/* forfaits — features first, then the price */}
            <section className="rounded-2xl p-4 sm:p-5" style={{ background: '#F7FAF8', border: `1px solid ${C.line}` }}>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-[13.5px] font-bold" style={{ color: C.ink }}>{t('landing.eyebrow.pricing')}</h2>
                  <p className="mt-0.5 text-[11px] text-[#8A9299]">{t('landing.pricing.sub')}</p>
                </div>
                {activePlan && (
                  <span className="rounded-full px-2.5 py-1 text-[10px] font-bold" style={{ background: C.mint, color: C.greenDark }}>
                    {t('dash.plan')} {activePlan}
                  </span>
                )}
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-3">
                {PLANS.map((p) => {
                  const isCurrent = activePlan === p.id;
                  const selected = choice === p.id;
                  return (
                    <div
                      key={p.id}
                      className="relative flex flex-col rounded-2xl bg-white p-4 transition-shadow"
                      style={{
                        border: `1px solid ${selected || p.popular ? C.green : C.line}`,
                        boxShadow: selected ? '0 18px 40px -32px rgba(16,32,26,0.75)' : undefined,
                      }}
                    >
                      {p.popular && !isCurrent && (
                        <span className="absolute -top-2.5 left-4 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-white" style={{ background: C.green }}>
                          {t('landing.pricing.popular')}
                        </span>
                      )}
                      {isCurrent && (
                        <span className="absolute -top-2.5 left-4 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-white" style={{ background: C.green }}>
                          {t('dash.current')}
                        </span>
                      )}

                      <p className="text-[12.5px] font-bold" style={{ color: C.ink }}>{t(p.nameKey)}</p>
                      <p className="mt-0.5 text-[10.5px] leading-snug text-[#8A9299]">{t(p.descKey)}</p>

                      <p className="mt-2 font-display text-[22px] font-extrabold leading-none tabular-nums" style={{ color: C.ink }}>
                        {money(p.amount, lang)}
                        <span className="ml-1 text-[10px] font-semibold text-[#8A9299]">FCFA</span>
                      </p>

                      <ul className="mt-3 flex-1 space-y-1.5">
                        {p.featureKeys.map((key) => (
                          <li key={key} className="flex items-start gap-1.5 text-[11px] leading-snug text-[#5E6B66]">
                            <Check size={12} className="mt-0.5 shrink-0" style={{ color: C.green }} />
                            {t(key)}
                          </li>
                        ))}
                      </ul>

                      <button
                        onClick={() => (isCurrent ? onOpenPlans() : (setChoice(p.id), checkout(p.id)))}
                        disabled={paying || isCurrent}
                        className="mt-3 w-full rounded-lg px-3 py-2 text-[11.5px] font-bold transition-colors disabled:opacity-70"
                        style={isCurrent ? { background: C.mint, color: C.greenDark } : { background: C.green, color: '#fff' }}
                      >
                        {isCurrent ? t('dash.current') : paying && selected ? t('landing.pricing.redirecting') : t('landing.pricing.pay', { price: `${money(p.amount, lang)} FCFA` })}
                      </button>
                    </div>
                  );
                })}
              </div>

              <p className="mt-2.5 text-[10.5px] text-[#8A9299]">{t('landing.pricing.note')}</p>
              {payError && <p className="mt-1 text-[11px] text-rose-600">{t('dash.payError')}</p>}
            </section>
          </div>
        )}
      </Shell>
    </motion.div>
  );
};

export default Dashboard;

export const unusedDashboardHelpers = {
  Timer,
};
