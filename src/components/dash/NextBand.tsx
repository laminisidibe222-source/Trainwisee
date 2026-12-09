import React from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, Dumbbell, Flame, Target, TrendingUp } from 'lucide-react';
import type { Plan } from '../../types/blueprint';
import { dayVolumes } from './planView';
import { C } from './theme';

/**
 * Bande « prochaine séance » + « régularité », calquée sur la fiche de match du
 * dashboard football : deux camps face à face, un chip VS au centre, une barre
 * empilée et quatre colonnes de chiffres. Toutes les valeurs sortent du plan ;
 * aucune n'est inventée.
 */
type T = (key: any, vars?: Record<string, string | number>) => string;

const setsOf = (raw: string) => {
  const m = String(raw).match(/\d+/g);
  return m ? Math.max(...m.map(Number)) : 3;
};

export const NextBand = ({
  plan,
  weeksIn,
  nextBlock,
  pt,
  t,
  locale,
  goalLabel,
  onOpen,
  onNew,
}: {
  plan: Plan;
  weeksIn: number;
  nextBlock: { weeks: string; focus: string; milestone: string } | undefined;
  pt: (text: string) => string;
  t: T;
  locale: string;
  goalLabel: string;
  onOpen: () => void;
  onNew: () => void;
}) => {
  const days = dayVolumes(plan);
  const sessions = plan.trainingPlan.frequency ?? days.length;
  const primary = days.reduce((a, d) => a + d.primary, 0);
  const accessory = days.reduce((a, d) => a + d.accessory, 0);
  const totalSets = primary + accessory;
  const minutes = days.reduce((a, d) => a + d.minutes, 0);
  const off = Math.max(0, 7 - sessions);

  // Classement des mouvements : séries cumulées sur la semaine, du plus lourd au plus léger.
  const ranking = (() => {
    const map = new Map<string, { name: string; sets: number; sessions: number }>();
    for (const d of plan.trainingPlan.days) {
      for (const e of d.exercises) {
        const cur = map.get(e.name) ?? { name: e.name, sets: 0, sessions: 0 };
        cur.sets += setsOf(e.sets);
        cur.sessions += 1;
        map.set(e.name, cur);
      }
    }
    return [...map.values()].sort((a, b) => b.sets - a.sets).slice(0, 6);
  })();

  const shares = [
    { label: t('dash2.primary'), value: primary, color: C.limeAccent },
    { label: t('dash2.accessory'), value: accessory, color: C.green },
    { label: t('dash2.rest'), value: off, color: 'rgba(32,48,43,0.24)' },
  ];
  const shareMax = shares.reduce((a, s) => a + s.value, 0) || 1;

  return (
    <>
      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        {/* Prochaine séance */}
        <section
          className="min-w-0 rounded-2xl bg-white p-4 sm:p-5"
          style={{ boxShadow: '0 14px 30px -30px rgba(16,32,26,0.55)', border: `1px solid ${C.line}` }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="mono text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.muted }}>
                {t('dash2.next')}
              </p>
              <h2 className="mt-1 truncate font-display text-[18px] font-extrabold" style={{ color: C.ink }}>
                {pt(plan.trainingPlan.split)}
              </h2>
            </div>
            <button onClick={onOpen} className="inline-flex items-center gap-1 text-[11px] font-bold" style={{ color: C.green }}>
              {t('dash2.viewPlan')} <ArrowUpRight size={12} />
            </button>
          </div>

          {/* Les deux camps */}
          <div className="mt-3 flex min-w-0 items-center justify-between gap-2 overflow-hidden rounded-2xl px-3 py-3" style={{ background: C.sage }}>
            <div className="min-w-0 flex-1 overflow-hidden text-center">
              <span
                className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white font-display text-[18px] font-extrabold"
                style={{ color: C.ink, border: `1px solid ${C.line}` }}
              >
                {weeksIn}
              </span>
              <p className="mt-1.5 truncate text-[11.5px] font-bold" style={{ color: C.ink }}>
                {t('dash2.week', { n: weeksIn })}
              </p>
              <p className="mono line-clamp-1 text-[9.5px] uppercase leading-tight tracking-[0.1em]" style={{ color: C.muted }}>
                {sessions} {t('dash2.perWeek')}
              </p>
            </div>

            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[10px] font-extrabold"
              style={{ background: C.limeAccent, color: '#1A2E05' }}
              aria-hidden
            >
              VS
            </span>

            <div className="min-w-0 flex-1 text-center">
              <span
                className="mx-auto grid h-14 w-14 place-items-center rounded-full font-display text-[14px] font-extrabold"
                style={{ background: C.panel, color: '#D9F99D' }}
              >
                {nextBlock ? pt(nextBlock.weeks).replace(/\s*semaines?/i, '') || '—' : '—'}
              </span>
              <p className="mt-1.5 truncate text-[11.5px] font-bold" style={{ color: C.ink }}>
                {nextBlock ? t('dash2.block') : t('dash2.noBlock')}
              </p>
              <p className="mono truncate text-[9.5px] uppercase tracking-[0.1em]" style={{ color: C.muted }}>
                {nextBlock ? pt(nextBlock.focus) : t('dash2.roadmapSub')}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px]" style={{ color: '#6B7A74' }}>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={12} /> {t('dash2.blockOf', { n: weeksIn })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Dumbbell size={12} /> {totalSets} {t('dash2.sets')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Target size={12} /> {goalLabel}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={onOpen}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-[12px] font-bold text-white sm:w-auto"
              style={{ background: C.green, color: '#241503' }}
            >
              {t('dash.openFull')} <ArrowRight size={13} />
            </button>
            <button
              onClick={onNew}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-[12px] font-semibold sm:w-auto"
              style={{ border: `1px solid ${C.line}`, color: C.ink }}
            >
              {t('dash.newProgram')}
            </button>
          </div>
        </section>

        {/* Régularité */}
        <section
          className="rounded-2xl bg-white p-4 sm:p-5"
          style={{ boxShadow: '0 14px 30px -30px rgba(16,32,26,0.55)', border: `1px solid ${C.line}` }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="mono text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.muted }}>
                {t('dash2.consistency')}
              </p>
              <p className="mt-1 font-display text-[17px] font-extrabold leading-none" style={{ color: C.ink }}>
                {sessions}
                <span className="ml-1 text-[11px] font-semibold" style={{ color: C.muted }}>
                  {t('dash2.perWeek')}
                </span>
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold" style={{ background: C.mint, color: C.greenDark }}>
              <TrendingUp size={11} /> {plan.trainingPlan.frequency ?? days.length}/7
            </span>
          </div>

          <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full" role="img" aria-label={t('dash2.splitAria')}>
            {shares.map((s) => (
              <span key={s.label} style={{ width: `${(s.value / shareMax) * 100}%`, background: s.color }} />
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { k: t('dash2.primary'), v: primary },
              { k: t('dash2.accessory'), v: accessory },
              { k: t('dash2.exercises'), v: days.reduce((a, d) => a + d.exercises, 0) },
              { k: t('dash2.rest'), v: off },
            ].map((s) => (
              <div key={s.k} className="rounded-xl px-2 py-2" style={{ background: C.sage }}>
                <p className="mono truncate text-[8px] uppercase leading-tight tracking-[0.1em]" style={{ color: C.muted }}>
                  {s.k}
                </p>
                <p className="font-display mt-0.5 text-[16px] font-extrabold leading-none tabular-nums" style={{ color: C.ink }}>
                  {s.v}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 border-t pt-2.5 text-[10px]" style={{ borderColor: C.line, color: C.muted }}>
            {shares.map((s) => (
              <span key={s.label} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} /> {s.label}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <Flame size={11} /> {minutes} min
            </span>
          </div>
        </section>
      </div>

      {/* Classement des mouvements */}
      <section className="mt-3 min-w-0 overflow-hidden rounded-2xl bg-white" style={{ border: `1px solid ${C.line}` }}>
        <div className="flex items-center justify-between px-4 pt-4 sm:px-5">
          <h2 className="font-display text-[15px] font-bold" style={{ color: C.ink }}>
            {t('dash2.ranking')}
          </h2>
          <button onClick={onOpen} className="text-[11px] font-bold" style={{ color: C.green }}>
            {t('dash2.viewAll')}
          </button>
        </div>

        <div
          className="mono hidden grid-cols-[28px_1.6fr_70px_70px] gap-2 px-4 pb-1.5 pt-3 text-[8.5px] uppercase tracking-[0.12em] sm:grid sm:px-5"
          style={{ color: '#A7B2AD' }}
        >
          <span>#</span>
          <span>{t('dash2.exercise')}</span>
          <span className="text-right">{t('dash2.sets')}</span>
          <span className="text-right">{t('dash2.freq')}</span>
        </div>

        <ul>
          {ranking.map((r, i) => (
            <li
              key={r.name}
              className="grid grid-cols-[24px_1fr_auto] items-center gap-2 border-t px-4 py-2.5 sm:grid-cols-[28px_1.6fr_70px_70px] sm:px-5"
              style={{ borderColor: 'rgba(32,48,43,0.05)' }}
            >
              <span className="mono text-[10px]" style={{ color: i === 0 ? C.green : C.muted }}>
                {i + 1}
              </span>
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[9px] font-bold"
                  style={{ background: i === 0 ? C.mint : C.sage, color: i === 0 ? C.greenDark : C.muted }}
                >
                  {r.name.slice(0, 2).toUpperCase()}
                </span>
                <span className={`truncate text-[11.5px] ${i === 0 ? 'font-bold' : 'font-semibold'}`} style={{ color: C.ink }}>
                  {pt(r.name)}
                </span>
              </span>
              <span className="mono hidden text-right text-[11px] tabular-nums sm:block" style={{ color: C.ink }}>
                {r.sets}
              </span>
              <span className="mono text-right text-[11px] tabular-nums" style={{ color: C.muted }}>
                {r.sessions}×
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
};
