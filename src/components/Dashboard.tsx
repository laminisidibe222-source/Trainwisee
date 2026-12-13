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
import { NextBand } from './dash/NextBand';
import { ShareDonut } from './dash/ShareDonut';
import { dayVolumes } from './dash/planView';
import { PLANS, isPlanId, money, type PlanId } from '../lib/plans';
import type { Plan } from '../types/blueprint';

type Action = 'dashboard' | 'plans' | 'new';

/**
 * Card component with crépuscule theme styling
 */
const Card = ({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <section
    className={`rounded-2xl p-4 sm:p-5 ${className}`}
    style={{
      background: '#fffdf8',
      border: '1px solid rgba(38, 33, 28, 0.1)',
      boxShadow: '0 2px 10px -4px rgba(64,52,38,0.10)',
    }}
  >
    {children}
  </section>
);

/**
 * Label component for form fields
 */
const Label = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500">{children}</p>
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

  useEffect(() => {
    // Ensure body has dusk mode when on dashboard route
    if (window) {
      document.body.classList.add('dusk-mode');
    }
  }, []);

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
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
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
            <h1 className="font-display text-[22px] font-extrabold tracking-tight sm:text-[26px] text-slate-100">
              {plan
                ? t('dash.greeting1', { name: firstName }) + ' ' + t('dash.greeting2', { week: weeksIn })
                : t('dash.greetingEmpty1', { name: firstName })}
            </h1>
            <p className="mt-0.5 text-[12px] text-slate-500">{today}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={load}
              aria-label={t('dash.refresh')}
              className="grid h-9 w-9 place-items-center rounded-full border border-[rgba(38,33,28,0.12)] bg-[#fffdf8] text-[#6b6155] hover:text-[#5f7a58]"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={onNew}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[12px] font-bold text-slate-950"
              style={{ background: '#26211c', color: '#fbf6ee' }}
            >
              <Plus size={14} /> {t('nav.newPlan')}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-[#e6c7b6] bg-[#fbeee6] p-3 text-[12px] text-[#8a5a2b]">
            <p className="font-semibold">{t('dash.errorTitle')}</p>
            <p className="mt-0.5 text-[#8a5a2b]">{tError(error.raw ?? '')}</p>
          </div>
        )}

        {loading && (
          <div className="mt-4 space-y-3">
            <div className="grid gap-3 lg:grid-cols-[1.45fr_1fr]">
              <div className="h-[190px] animate-pulse rounded-2xl bg-[#efe6d6]" />
              <div className="h-[190px] animate-pulse rounded-2xl bg-[#f3ece0]" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[104px] animate-pulse rounded-2xl bg-[#f3ece0]" />
              ))}
            </div>
          </div>
        )}

        {data && !plan && (
          <Card className="mt-4 !p-0 overflow-hidden">
            <div className="grid gap-0 sm:grid-cols-[1.25fr_1fr]">
              <div className="p-6">
                <Label>{t('dash.greetingEmpty2')}</Label>
                <h2 className="mt-2 font-display text-[22px] font-extrabold leading-tight text-slate-100">
                  {t('dash.subEmpty')}
                </h2>
                <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-slate-500">{t('landing.hero.sub')}</p>
                <button
                  onClick={onNew}
                  className="mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[12.5px] font-bold text-slate-950"
                  style={{ background: '#26211c', color: '#fbf6ee' }}
                >
                  <Sparkles size={14} /> {t('landing.hero.cta')}
                </button>
              </div>
              <div className="relative hidden overflow-hidden sm:block" style={{ background: 'radial-gradient(120% 100% at 50% 0%, #f6efe2 0%, #efe6d6 70%)' }}>
                <svg className="absolute inset-0 h-full w-full opacity-20" viewBox="0 0 200 200" aria-hidden>
                  <circle cx="100" cy="100" r="66" fill="none" stroke="#ffd98a" strokeOpacity="0.3" />
                  <circle cx="100" cy="100" r="44" fill="none" stroke="#ffd98a" strokeOpacity="0.2" />
                  <circle cx="150" cy="60" r="10" fill="#ffd98a" />
                </svg>
              </div>
            </div>
          </Card>
        )}

        {data && plan && (
          <div className="mt-4 space-y-3">
            <NextBand
              plan={plan}
              weeksIn={weeksIn}
              nextBlock={nextBlock}
              pt={pt}
              t={t}
              locale={locale}
              goalLabel={goalLabel}
              onOpen={openLatest}
              onNew={onNew}
            />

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
                    <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: 'rgba(168,195,160,0.22)', color: '#5f7a58' }}>
                      <Icon size={15} />
                    </span>
                  </div>
                  <p className="mt-2 font-display text-[24px] font-extrabold leading-none tabular-nums text-slate-100">
                    {value}
                    <span className="ml-1 text-[11px] font-semibold text-slate-500">{unit}</span>
                  </p>
                  <p className="mt-1.5 truncate text-[10.5px] text-slate-500" title={sub}>{sub}</p>
                </Card>
              ))}
            </div>

            {/* row 3 — sessions + macros */}
            <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
              <Card className="!p-0">
                <div className="flex items-center justify-between px-4 pb-2 pt-4 sm:px-5">
                  <h2 className="text-[13.5px] font-bold text-slate-100">{t('dash.recentSessions')}</h2>
                  <button onClick={openLatest} aria-label={t('dash.openFull')} className="grid h-8 w-8 place-items-center rounded-lg bg-[#f3ece0] text-[#5f7a58]">
                    <ArrowRight size={14} />
                  </button>
                </div>

                <div className="hidden grid-cols-[64px_1.4fr_1fr_70px_70px_20px] gap-2 px-4 pb-1.5 pt-2 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 sm:grid sm:px-5">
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
                      ? { label: t('dash.badgePush'), bg: 'rgba(245,180,85,0.16)', color: '#ffd98a' }
                      : index % 3 === 1
                        ? { label: t('dash.badgePull'), bg: 'rgba(212,87,156,0.18)', color: '#ffb3d1' }
                        : { label: t('dash.badgeLegs'), bg: 'rgba(169,123,255,0.18)', color: '#c9b0ff' };
                    return (
                      <li
                        key={`${day.day}-${index}`}
                        className="grid grid-cols-[1fr_auto] items-center gap-2 border-t border-slate-700/30 px-4 py-2.5 sm:grid-cols-[64px_1.4fr_1fr_70px_70px_20px] sm:px-5"
                      >
                        <span className="text-[11.5px] font-bold text-[#26211c]">{pt(day.day)}</span>
                        <span className="truncate text-[11.5px] text-slate-500">{pt(day.focus)}</span>
                        <span className="col-span-2 sm:col-span-1">
                          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold" style={{ background: badge.bg, color: badge.color }}>
                            {badge.label}
                          </span>
                        </span>
                        <span className="hidden text-right text-[11px] tabular-nums text-slate-500 sm:block">{day.total}</span>
                        <span className="hidden text-right text-[11px] tabular-nums text-slate-500 sm:block">{day.minutes}</span>
                        <button onClick={openLatest} aria-label={t('dash.openFull')} className="hidden text-slate-500 hover:text-lime-400 sm:block">
                          <ChevronRight size={14} />
                        </button>
                        <span className="col-span-2 flex gap-3 text-[10px] text-slate-500 sm:hidden">
                          <span>{day.total} {t('dash.sets')}</span>
                          <span>{day.minutes} {t('dash.minutes')}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <button
                  onClick={openLatest}
                  className="flex w-full items-center justify-center gap-1.5 border-t border-slate-700/30 py-2.5 text-[11.5px] font-bold text-lime-400"
                >
                  {t('dash.seeMore')} <ArrowRight size={13} />
                </button>
              </Card>

              <Card>
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-[13.5px] font-bold text-slate-100">{t('dash.macroSplit')}</h2>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">{t('dash.tile.proteinSub', {
                      pct: Math.round(((plan.nutritionPlan.proteinG * 4) / Math.max(1, plan.nutritionPlan.kcal)) * 100),
                    })}</p>
                  </div>
                  <button onClick={openLatest} aria-label={t('dash.openFull')} className="grid h-8 w-8 place-items-center rounded-lg bg-[#f3ece0] text-[#5f7a58]">
                    <ArrowRight size={14} />
                  </button>
                </div>

                <div className="mt-2 border-t border-slate-700/30 pt-2">
                  <ShareDonut
                    proteinG={plan.nutritionPlan.proteinG}
                    carbsG={plan.nutritionPlan.carbsG}
                    fatG={plan.nutritionPlan.fatG}
                    kcal={plan.nutritionPlan.kcal}
                  />
                </div>

                <div className="mt-2 border-t border-slate-700/30 pt-2">
                  <button onClick={onOpenPlans} className="flex w-full items-center justify-between text-[11px] font-semibold text-lime-400">
                    <span>{activePlan ? `${t('dash.plan')} ${activePlan}` : t('dash.forfaitFree')}</span>
                    <ArrowUpRight size={13} style={{ color: '#5f7a58' }} />
                  </button>
                </div>
              </Card>
            </div>

            {data.recent.length > 0 && (
              <Card>
                <div className="flex items-center justify-between">
                  <h2 className="text-[13.5px] font-bold text-slate-100">{t('dash.otherBlueprints')}</h2>
                  <button onClick={onOpenPlans} className="text-[11px] font-bold text-lime-400">
                    {t('dash.allPlans')}
                  </button>
                </div>
                <ul className="mt-2 divide-y divide-slate-700/30">
                  {data.recent.slice(0, 3).map((item) => (
                    <li key={item.id}>
                      <button
                        onClick={() => onOpenPlanId?.(item.id)}
                        className="flex w-full items-center justify-between gap-3 py-2 text-left"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[12px] font-semibold text-slate-100">
                            {t(item.goal ? (`goal.${item.goal}` as TKey) : 'goal.none')}
                          </span>
                          <span className="block text-[10.5px] text-slate-500">
                            {new Date(item.createdAt).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </span>
                        <ChevronRight size={14} style={{ color: 'rgba(38,33,28,0.35)' }} />
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {/* forfaits — features first, then the price */}
            <section className="rounded-2xl p-4 sm:p-5" style={{ background: '#fffdf8', border: '1px solid rgba(38,33,28,0.1)' }}>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-[13.5px] font-bold text-slate-100">{t('landing.eyebrow.pricing')}</h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">{t('landing.pricing.sub')}</p>
                </div>
                {activePlan && (
                  <span className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em]" style={{ background: '#f5b455', color: '#20143a' }}>
                    {t('dash.current')}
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
                      className="relative flex flex-col rounded-2xl p-4 transition-shadow"
                      style={{
                        border: `1.5px solid ${selected || p.popular ? '#c47352' : 'rgba(38,33,28,0.12)'}`,
                        boxShadow: selected ? '0 24px 44px -34px rgba(196,115,82,0.55)' : undefined,
                      }}
                    >
                      {p.popular && !isCurrent && (
                        <span className="absolute -top-2.5 left-4 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em]" style={{ background: '#26211c', color: '#fbf6ee' }}>
                          {t('landing.pricing.popular')}
                        </span>
                      )}
                      {isCurrent && (
                        <span className="absolute -top-2.5 left-4 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em]" style={{ background: '#26211c', color: '#fbf6ee' }}>
                          {t('dash.current')}
                        </span>
                      )}

                      <p className="text-[12.5px] font-bold text-slate-100">{t(p.nameKey)}</p>
                      <p className="mt-0.5 text-[10.5px] leading-snug text-slate-500">{t(p.descKey)}</p>

                      <p className="mt-2 font-display text-[22px] font-extrabold leading-none tabular-nums text-slate-100">
                        {p.amount}
                        <span className="ml-1 text-[10px] font-semibold text-slate-500">FCFA</span>
                      </p>

                      <ul className="mt-3 flex-1 space-y-1.5">
                        {p.featureKeys.map((key) => (
                          <li key={key} className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-500">
                            <Check size={12} className="mt-0.5 shrink-0" style={{ color: '#5f7a58' }} />
                            {t(key)}
                          </li>
                        ))}
                      </ul>

                      <button
                        onClick={() => (isCurrent ? onOpenPlans() : (setChoice(p.id), checkout(p.id)))}
                        disabled={paying || isCurrent}
                        className="mt-3 w-full rounded-lg px-3 py-2 text-[11.5px] font-bold text-slate-950 transition-colors disabled:opacity-70"
                        style={isCurrent ? { background: 'rgba(168,195,160,0.24)', color: '#3f5a3a' } : { background: '#26211c', color: '#fbf6ee' }}
                      >
                        {isCurrent ? t('dash.current') : paying && selected ? t('landing.pricing.redirecting') : t('landing.pricing.pay', { price: `${p.amount} FCFA` })}
                      </button>
                    </div>
                  );
                })}
              </div>

              <p className="mt-2.5 text-[10.5px] text-slate-500">{t('landing.pricing.note')}</p>
              {payError && <p className="mt-1 text-[11px] text-amber-400">{t('dash.payError')}</p>}
            </section>
          </div>
        )}
      </Shell>
    </motion.div>
  );
};

export default Dashboard;