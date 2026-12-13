import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { INJURY_AREAS, OnboardingData, type InjuryArea } from '../types/onboarding';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import confetti from 'canvas-confetti';
import { LanguageToggle, useI18n, type TKey } from '../i18n';

const STEPS: { label: TKey; section: TKey; help: TKey }[] = [
  { label: 'wizard.nav.profile', section: 'wizard.section.profile', help: 'wizard.help.profile' },
  { label: 'wizard.nav.body', section: 'wizard.section.body', help: 'wizard.help.body' },
  { label: 'wizard.nav.goal', section: 'wizard.section.goal', help: 'wizard.help.goal' },
  { label: 'wizard.nav.training', section: 'wizard.section.training', help: 'wizard.help.training' },
  { label: 'wizard.nav.nutrition', section: 'wizard.section.nutrition', help: 'wizard.help.nutrition' },
];

const EQUIPMENT = ['barbell', 'dumbbell', 'rack', 'cables', 'machines', 'bodyweight'] as const;
const GOALS = ['build_muscle', 'lose_fat', 'recomp', 'athletic_performance'] as const;
const ACTIVITY = ['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'athlete'] as const;
const EXPERIENCE = ['beginner', 'intermediate', 'advanced'] as const;
const DIETS = ['standard', 'vegetarian', 'vegan', 'keto', 'paleo'] as const;
const BUDGETS = ['low', 'medium', 'high'] as const;

const fieldBase =
  'h-11 rounded-xl border border-[rgba(38,33,28,0.14)] bg-[#f6efe2] px-4 text-sm text-[#26211c] outline-none transition-colors focus:border-[#5f7a58] focus:ring-2 focus:ring-[rgba(95,122,88,0.18)]';

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid items-center gap-2 sm:grid-cols-[180px_1fr] sm:gap-4">
    <label className="text-[11px] font-semibold text-[#6b6155]">{label}</label>
    <div className="min-w-0">{children}</div>
  </div>
);

/**
 * Onboarding wizard with crépuscule theme - five-step marker, label-left rows
 * and gold/cream action buttons. Designed to match the TrainWise twilight aesthetic.
 */
export const OnboardingWizard = ({
  onComplete,
  onCancel,
  embedded = false,
}: {
  onComplete: (data: OnboardingData) => void;
  onCancel?: () => void;
  embedded?: boolean;
}) => {
  const [step, setStep] = useState(1);
  const { t } = useI18n();
  const [formData, setFormData] = useState<Partial<OnboardingData>>({
    age: 28,
    sex: 'male',
    heightCm: 178,
    weightKg: 78,
    bodyfatPct: 15,
    goal: 'build_muscle',
    activityLevel: 'moderately_active',
    experience: 'intermediate',
    equipment: ['barbell', 'dumbbell', 'rack'],
    injuries: [],
    sleepHours: 7,
    dietPreference: 'standard',
    allergies: [],
    budget: 'medium',
  });

  const updateField = (key: keyof OnboardingData, value: unknown) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const toggleList = (key: 'equipment' | 'injuries', value: string) => {
    const current = (formData[key] as string[] | undefined) ?? [];
    updateField(key, current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  };

  const handleNext = () => {
    if (step < 5) setStep(step + 1);
    else {
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#ffd98a', '#f5b455', '#ff6b8a', '#a855f7'],
      });
      onComplete(formData as OnboardingData);
    }
  };

  const current = STEPS[step - 1];

  return (
    <div
      className={`${embedded ? '' : 'min-h-screen'} relative overflow-hidden`}
      style={embedded ? undefined : { background: 'radial-gradient(120% 100% at 50% 0%, #2a1f5a 0%, #1a1240 70%)' }}
    >
      <div className="w-full max-w-[780px]">
        {!embedded && (
          <div className="mb-6 flex items-center justify-between">
            <LanguageToggle />
            {onCancel && (
              <button onClick={onCancel} className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6b6155] hover:text-[#5f7a58]">
                {t('wizard.cancel')}
              </button>
            )}
          </div>
        )}

        <div className="rounded-[26px] border border-[rgba(38,33,28,0.08)] bg-[#fffdf8] px-5 pb-7 pt-7 shadow-[0_24px_60px_-44px_rgba(64,52,38,0.5)] max-w-none sm:px-6 sm:pb-8 sm:pt-8">
          <div className="flex items-center justify-between gap-3 sm:justify-center">
            <h1 className="text-center text-sm font-bold text-[#26211c] sm:text-base">{t('wizard.title')}</h1>
            <span className="hidden sm:inline text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500 sm:hidden">
              {t('wizard.stepShort', { n: step })}
            </span>
          </div>

          {/* stepper */}
          <ol className="mt-7 flex items-start justify-between gap-1 sm:mt-8" aria-label={t('wizard.step', { n: step })}>
            {STEPS.map((item, index) => {
              const n = index + 1;
              const done = n < step;
              const active = n === step;
              return (
                <li key={item.label} className="relative flex min-w-0 flex-1 flex-col items-center">
                  {index > 0 && (
                    <span
                      aria-hidden
                      className="absolute right-1/2 top-[16px] h-[2px] w-full"
                      style={{ background: done || active ? '#c47352' : 'rgba(38,33,28,0.12)' }}
                    />
                  )}
                  <span
                    aria-hidden
                    className="relative grid h-[36px] w-[36px] place-items-center rounded-full text-[13px] font-bold"
                    style={
                      done
                        ? { background: '#c47352', color: '#fff9f2' }
                        : active
                          ? { background: '#fdf1e9', color: '#c47352', boxShadow: 'inset 0 0 0 2.5px #c47352' }
                          : { background: '#f3ece0', color: '#9c9083', boxShadow: 'inset 0 0 0 1px rgba(38,33,28,0.1)' }
                    }
                  >
                    {done ? '✓' : n}
                  </span>
                  <span
                    className="mt-3 max-w-[68px] text-center text-[9.5px] leading-[1.2] sm:max-w-[90px] sm:text-[11px]"
                  >
                    {t(item.label)}
                  </span>
                </li>
              );
            })}
          </ol>

          {/* section header */}
          <div className="mt-8 border-b border-slate-700/50 pb-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#c47352]">{t(current.section)}</p>
            <p className="mt-1 text-[11px] text-[#6b6155]">{t(current.help)}</p>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22 }}
              className="mt-6 space-y-4"
            >
              {step === 1 && (
                <>
                  <Row label={t('wizard.age')}>
                    <input
                      type="number"
                      min={13}
                      max={100}
                      value={formData.age ?? ''}
                      onChange={(e) => updateField('age', Number(e.target.value))}
                      className={fieldBase}
                    />
                  </Row>

                  <Row label={t('wizard.sex')}>
                    <select value={formData.sex} onChange={(e) => updateField('sex', e.target.value)} className={fieldBase}>
                      <option value="male">{t('wizard.sex.male')}</option>
                      <option value="female">{t('wizard.sex.female')}</option>
                      <option value="other">{t('wizard.sex.other')}</option>
                    </select>
                  </Row>

                  <Row label={t('wizard.activity')}>
                    <select
                      value={formData.activityLevel}
                      onChange={(e) => updateField('activityLevel', e.target.value)}
                      className={fieldBase}
                    >
                      {ACTIVITY.map((level) => (
                        <option key={level} value={level}>
                          {t(`wizard.act.${level}` as TKey)}
                        </option>
                      ))}
                    </select>
                  </Row>
                </>
              )}

              {step === 2 && (
                <>
                  <Row label={t('wizard.height')}>
                    <input
                      type="number"
                      value={formData.heightCm ?? ''}
                      onChange={(e) => updateField('heightCm', Number(e.target.value))}
                      className={fieldBase}
                    />
                  </Row>
                  <Row label={t('wizard.weight')}>
                    <input
                      type="number"
                      value={formData.weightKg ?? ''}
                      onChange={(e) => updateField('weightKg', Number(e.target.value))}
                      className={fieldBase}
                    />
                  </Row>
                  <Row label={t('wizard.bodyfat')}>
                    <input
                      type="number"
                      value={formData.bodyfatPct ?? ''}
                      onChange={(e) => updateField('bodyfatPct', Number(e.target.value))}
                      className={fieldBase}
                      placeholder="—"
                    />
                  </Row>
                </>
              )}

              {step === 3 && (
                <>
                  <Row label={t('wizard.goal.q')}>
                    <select value={formData.goal} onChange={(e) => updateField('goal', e.target.value)} className={`${fieldBase} sm:max-w-[280px]`}>
                      {GOALS.map((goal) => (
                        <option key={goal} value={goal}>
                          {t(`wizard.goal.${goal}` as TKey)}
                        </option>
                      ))}
                    </select>
                  </Row>
                  <Row label={t('wizard.experience')}>
                    <select
                      value={formData.experience}
                      onChange={(e) => updateField('experience', e.target.value)}
                      className={`${fieldBase} sm:max-w-[220px]`}
                    >
                      {EXPERIENCE.map((level) => (
                        <option key={level} value={level}>
                          {t(`wizard.exp.${level}` as TKey)}
                        </option>
                      ))}
                    </select>
                  </Row>
                  <Row label={t('wizard.activity')}>
                    <select
                      value={formData.activityLevel}
                      onChange={(e) => updateField('activityLevel', e.target.value)}
                      className={fieldBase}
                    >
                      {ACTIVITY.map((level) => (
                        <option key={level} value={level}>
                          {t(`wizard.act.${level}` as TKey)}
                        </option>
                      ))}
                    </select>
                  </Row>
                </>
              )}

              {step === 4 && (
                <>
                  <Row label={t('wizard.equipment.q')}>
                    <div className="flex flex-wrap gap-1.5">
                      {EQUIPMENT.map((eq) => {
                        const on = formData.equipment?.includes(eq);
                        return (
                          <button
                            key={eq}
                            type="button"
                            onClick={() => toggleList('equipment', eq)}
                            aria-pressed={on}
                            className="rounded-full border px-3.5 py-1.5 text-[11px] font-semibold capitalize transition-colors"
                            style={
                              on
                                ? { borderColor: '#c47352', background: 'rgba(230,162,132,0.2)', color: '#a95a3c' }
                                : { borderColor: 'rgba(38,33,28,0.14)', color: '#6b6155' }
                            }
                          >
                            {t(`wizard.eq.${eq}` as TKey)}
                          </button>
                        );
                      })}
                    </div>
                  </Row>
                  <Row label={t('wizard.injuries.q')}>
                    <div className="flex flex-wrap gap-1.5">
                      {INJURY_AREAS.map((area: InjuryArea) => {
                        const on = (formData.injuries ?? []).includes(area);
                        return (
                          <button
                            key={area}
                            type="button"
                            onClick={() => toggleList('injuries', area)}
                            aria-pressed={on}
                            className="rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition-colors"
                            style={
                              on
                                ? { borderColor: '#c47352', background: 'rgba(196,115,82,0.16)', color: '#a95a3c' }
                                : { borderColor: 'rgba(38,33,28,0.14)', color: '#6b6155' }
                            }
                          >
                            {t(`wizard.inj.${area}` as TKey)}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[10.5px] text-[#9c9083]">{t('wizard.injuries.optional')}</p>
                  </Row>
                </>
              )}

              {step === 5 && (
                <>
                  <Row label={t('wizard.diet')}>
                    <select
                      value={formData.dietPreference}
                      onChange={(e) => updateField('dietPreference', e.target.value)}
                      className={fieldBase}
                    >
                      {DIETS.map((diet) => (
                        <option key={diet} value={diet}>
                          {t(`wizard.diet.${diet}` as TKey)}
                        </option>
                      ))}
                    </select>
                  </Row>
                  <Row label={t('wizard.budget')}>
                    <select
                      value={formData.budget}
                      onChange={(e) => updateField('budget', e.target.value)}
                      className={`${fieldBase} sm:max-w-[220px]`}
                    >
                      {BUDGETS.map((budget) => (
                        <option key={budget} value={budget}>
                          {t(`wizard.budget.${budget}` as TKey)}
                        </option>
                      ))}
                    </select>
                  </Row>
                  <Row label={t('wizard.sleep')}>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={formData.sleepHours ?? ''}
                      onChange={(e) => updateField('sleepHours', Number(e.target.value))}
                      className={`${fieldBase} sm:max-w-[120px]`}
                    />
                  </Row>
                </>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between border-t border-slate-700/30 pt-5">
            {step > 1 ? (
              <button
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5f7a58]"
              >
                <ChevronLeft size={14} /> {t('wizard.back')}
              </button>
            ) : (
              <span />
            )}
            <button
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[12px] font-bold text-slate-950 transition-opacity hover:opacity-90"
              style={{ background: '#26211c', color: '#fbf6ee' }}
            >
              {step === 5 ? t('wizard.generate') : t('wizard.continue')} <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};