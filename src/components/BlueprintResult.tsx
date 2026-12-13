import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Flame, Dumbbell, Moon, Map, Database, ShieldAlert } from 'lucide-react';
import type { Plan } from '../types/blueprint';
import type { User } from '../lib/api';
import { planText, useI18n, type TKey } from '../i18n';
import { Shell } from './dash/Shell';

const Cell = ({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) => (
  <div className="glass-card rounded-2xl border border-slate-600/30 p-5 bg-slate-900/30">
    <div className="flex items-center gap-2 text-lime-400 text-xs font-semibold uppercase tracking-wider">
      {icon} {label}
    </div>
    <p className="mt-3 text-2xl font-bold text-slate-100 tracking-tight tabular-nums">{value}</p>
    {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
  </div>
);

export const BlueprintResult = ({
  plan,
  id,
  user,
  onRestart,
  onBack,
  onDashboard,
  onPlans,
  onLogout,
}: {
  plan: Plan;
  id: number;
  user: User;
  onRestart: () => void;
  onBack: () => void;
  onDashboard: () => void;
  onPlans: () => void;
  onLogout: () => void;
}) => {
  const { nutritionPlan: n, trainingPlan: tp, recoveryPlan: r, roadmap } = plan;
  const { t, lang } = useI18n();

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <Shell
        user={user}
        active="plans"
        onLogout={onLogout}
        onNavigate={(a) => (a === 'dashboard' ? onDashboard() : a === 'plans' ? onPlans() : onRestart())}
        title={
          <div className="flex items-center gap-2">
            <button
              onClick={onBack}
              aria-label={t('result.back')}
              className="grid h-8 w-8 place-items-center rounded-full border border-slate-600/30 bg-slate-900/30 text-slate-400 transition-colors hover:text-lime-400"
            >
              <ArrowLeft size={15} />
            </button>
            <h1 className="text-lg font-bold tracking-tight text-slate-100">
              {t('plans.card.title', { id })}
            </h1>
          </div>
        }
      >
        <div className="py-8 space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-6 border-b border-slate-600/30 pb-8 bg-slate-900/30">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-lime-400">
              <Database size={14} /> {t('result.saved')}
            </p>
            <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-slate-100">
              {t('result.title1')} <span className="text-lime-400">{t('result.title2')}</span>
            </h1>
            <p className="mt-3 text-slate-500 max-w-xl">
              {t('result.meta', { split: planText(lang, tp.split), n: tp.frequency, version: plan.modelVersion })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onRestart}
              className="rounded-full bg-lime-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:shadow-lg hover:shadow-lime-500/25"
            >
              {t('result.startOver')}
            </button>
          </div>
        </header>

        {/* nutrition */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Flame size={14} /> {t('result.nutrition')}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Cell icon={null} label={t('result.intake')} value={`${n.kcal}`} sub={t('result.intakeSub')} />
            <Cell
              icon={null}
              label={t('result.protein')}
              value={`${n.proteinG} g`}
              sub={t('result.proteinSub', { pct: ((n.proteinG / (n.kcal / 4)) * 100).toFixed(0) })}
            />
            <Cell icon={null} label={t('result.carbs')} value={`${n.carbsG} g`} sub={t('result.carbsSub')} />
            <Cell icon={null} label={t('result.fat')} value={`${n.fatG} g`} sub={t('result.fatSub')} />
          </div>
          <p className="text-xs text-slate-500">
            {t('result.math', { bmr: n.bmr, tdee: n.tdee })}
          </p>
        </section>

        {/* training */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Dumbbell size={14} /> {t('result.training')} — {tp.split}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {tp.days.map((d) => (
              <div key={d.day} className="glass-card rounded-2xl border border-slate-600/30 bg-slate-900/30 p-4">
                <div className="flex items-baseline justify-between">
                  <p className="font-bold text-slate-100">{planText(lang, d.day)}</p>
                  <span className="text-[9px] uppercase tracking-wider text-lime-400">{planText(lang, d.focus)}</span>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {d.exercises.map((e) => (
                    <li key={e.name} className="text-xs text-slate-500 justify-between">
                      <span>{planText(lang, e.name)}</span>
                      <span className="font-mono text-xxs text-slate-600">
                        {e.sets} × {e.reps}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">{planText(lang, tp.progression)}</p>
        </section>

        {/* injury adaptations */}
        {!!tp.substitutions?.length && (
          <section className="rounded-2xl border border-amber-500/30 bg-amber-900/10 p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <ShieldAlert size={14} /> {t('result.adapted')}
            </h2>
            <p className="text-xs text-amber-400/80">{t('result.adaptedSub')}</p>
            <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-2">
              {tp.substitutions.map((sub) => (
                <li key={`${sub.from}-${sub.to}`} className="text-xs">
                  <span className="text-slate-500 line-through">{sub.from}</span>
                  <span className="mx-1 text-amber-500">→</span>
                  <span className="font-semibold text-slate-950">{sub.to}</span>
                  <span className="block text-[10px] text-slate-600 mt-0.5">
                    {t(`injury.reason.${sub.injury}` as TKey)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* recovery + roadmap */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="glass-card rounded-2xl border border-slate-600/30 bg-slate-900/30 p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Moon size={14} /> {t('result.recovery')}
            </h2>
            <p className="text-sm text-slate-400">{t('result.sleepDeload', { sleep: r.sleepTarget, weeks: r.deloadEveryWeeks })}</p>
            <p className="text-sm text-slate-500">{planText(lang, r.cardio)}</p>
            <p className="text-xs text-slate-500">{planText(lang, r.readinessCheck)}</p>
          </div>
          <div className="glass-card rounded-2xl border border-slate-600/30 bg-slate-900/30 p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Map size={14} /> {t('result.roadmap')}
            </h2>
            <ul className="space-y-2">
              {roadmap.map((w) => (
                <li key={w.weeks} className="text-xs">
                  <span className="font-mono text-xxs text-lime-400 mr-2">W{w.weeks}</span>
                  <span className="text-slate-950 font-semibold">{planText(lang, w.focus)}</span>
                  <span className="text-slate-500"> — {planText(lang, w.milestone)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
        </div>
      </Shell>
    </motion.div>
  );
};