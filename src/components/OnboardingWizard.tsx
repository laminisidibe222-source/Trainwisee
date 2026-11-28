import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { INJURY_AREAS, OnboardingData, type InjuryArea } from '../types/onboarding';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import confetti from 'canvas-confetti';
import { LanguageToggle, useI18n, type TKey } from '../i18n';

const GREEN = '#1D6A52';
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
  'h-9 w-full rounded-[5px] border border-[#DCDCDC] bg-white px-3 text-[13px] text-[#3E4A52] outline-none transition-colors focus:border-[#1D6A52] focus:ring-2 focus:ring-[#1D6A52]/12';

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid items-center gap-1.5 sm:grid-cols-[190px_1fr] sm:gap-4">
    <label className="text-[12.5px] text-[#3E4A52]">{label}</label>
    <div className="min-w-0">{children}</div>
  </div>
);

/**
 * Onboarding rebuilt from the "create your profile" reference: a white card on
 * a pale mint wash, a five-step marker, label-left rows and one green action.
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
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 }, colors: ['#1D6A52', '#B6FF3C', '#84CC16'] });
      onComplete(formData as OnboardingData);
    }
  };

  const current = STEPS[step - 1];

  return (
    <div
      className={`${embedded ? '' : 'min-h-screen px-4 py-10 sm:py-14'} relative flex justify-center text-[#3E4A52]`}
      style={embedded ? undefined : { background: 'linear-gradient(150deg, #EDF6F0 0%, #F7FBF8 45%, #E4F1E9 100%)' }}
    >
      <div className="w-full max-w-[760px]">
        {!embedded && (
          <div className="mb-5 flex items-center justify-between">
            <LanguageToggle />
            {onCancel && (
              <button onClick={onCancel} className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#6B7A74] hover:text-[#1D6A52]">
                {t('wizard.cancel')}
              </button>
            )}
          </div>
        )}

        <div className="rounded-[10px] bg-white px-5 pb-6 pt-6 shadow-[0_30px_70px_-50px_rgba(16,32,26,0.45)] sm:px-12 sm:pb-8 sm:pt-8">
          <div className="flex items-center justify-between gap-3 sm:justify-center">
            <h1 className="text-center text-[17px] font-semibold text-[#3E4A52]">{t('wizard.title')}</h1>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A9299] sm:hidden">
              {t('wizard.stepShort', { n: step })}
            </span>
          </div>

          {/* stepper */}
          <ol className="mt-6 flex items-start justify-between gap-1 sm:mt-7" aria-label={t('wizard.step', { n: step })}>
            {STEPS.map((item, index) => {
              const n = index + 1;
              const done = n < step;
              const active = n === step;
              return (
                <li key={item.label} className="relative flex min-w-0 flex-1 flex-col items-center">
                  {index > 0 && (
                    <span
                      aria-hidden
                      className="absolute right-1/2 top-[15px] h-[2px] w-full"
                      style={{ background: done || active ? GREEN : '#E1E5E3' }}
                    />
                  )}
                  <span
                    aria-hidden
                    className="relative grid h-[30px] w-[30px] place-items-center rounded-full text-[12px] font-bold"
                    style={
                      done
                        ? { background: GREEN, color: '#fff' }
                        : active
                          ? { background: '#fff', color: GREEN, boxShadow: `inset 0 0 0 2px ${GREEN}` }
                          : { background: '#fff', color: '#A7B2AD', boxShadow: 'inset 0 0 0 1px #DCE3E0' }
                    }
                  >
                    {done ? '✓' : n}
                  </span>
                  <span
                    className="mt-2 max-w-[62px] text-center text-[9px] leading-[1.15] sm:max-w-[86px] sm:text-[10.5px]"
                    style={{ color: done || active ? GREEN : '#A7B2AD' }}
                  >
                    {t(item.label)}
                  </span>
                </li>
              );
            })}
          </ol>

          {/* section header */}
          <div className="mt-8 border-b border-[#EAEEEC] pb-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#3E4A52]">{t(current.section)}</p>
            <p className="mt-1 text-[11.5px] text-[#8A9299]">{t(current.help)}</p>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.18 }}
              className="mt-5 space-y-3.5"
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
                            className="rounded-full border px-3 py-1.5 text-[11.5px] font-semibold capitalize transition-colors"
                            style={
                              on
                                ? { borderColor: GREEN, background: 'rgba(29,106,82,0.10)', color: GREEN }
                                : { borderColor: '#DCE3E0', color: '#6B7A74' }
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
                            className="rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-colors"
                            style={
                              on
                                ? { borderColor: '#C98A1B', background: 'rgba(245,165,36,0.14)', color: '#8A5E12' }
                                : { borderColor: '#DCE3E0', color: '#6B7A74' }
                            }
                          >
                            {t(`wizard.inj.${area}` as TKey)}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[10.5px] text-[#A7B2AD]">{t('wizard.injuries.optional')}</p>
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

          <div className="mt-8 flex items-center justify-between border-t border-[#EAEEEC] pt-4">
            {step > 1 ? (
              <button
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold"
                style={{ color: GREEN }}
              >
                <ChevronLeft size={15} /> {t('wizard.back')}
              </button>
            ) : (
              <span />
            )}
            <button
              onClick={handleNext}
              className="inline-flex items-center gap-1 rounded-[5px] px-5 py-2 text-[12.5px] font-bold text-white transition-opacity hover:opacity-90"
              style={{ background: GREEN }}
            >
              {step === 5 ? t('wizard.generate') : t('wizard.continue')} <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
