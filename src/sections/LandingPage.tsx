import React, { Suspense } from 'react';
// three.js is ~600 kB of the bundle and only the hero needs it — keep it out of
// the first paint and let the Suspense fallback cover the gap on slow links.
const HeroScene = React.lazy(() =>
  import('../three/HeroScene').then((m) => ({ default: m.HeroScene }))
);
import { Logo, Avatar } from '../components/Logo';
import {
  ArrowRight,
  Activity,
  Zap,
  ShieldCheck,
  Download,
  Sparkles,
  Check,
  Menu,
  X,
  LogIn,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { startCheckout, type User } from '../lib/api';
import { PLANS, money, type PlanId } from '../lib/plans';
import { planText, LanguageToggle, useI18n, type TKey } from '../i18n';
import Tilt3D from '../components/Tilt3D';


const GALLERY: { src: string; span: string; height: string; label: TKey; sub: TKey; chip: TKey }[] = [
  { src: '/images/strength.jpg', span: 'lg:col-span-7', height: 'h-[300px] sm:h-[340px]', label: 'landing.ph.g1.label', sub: 'landing.ph.g1.sub', chip: 'landing.ph.g1.chip' },
  { src: '/images/running.jpg', span: 'lg:col-span-5', height: 'h-[300px] sm:h-[340px]', label: 'landing.ph.g2.label', sub: 'landing.ph.g2.sub', chip: 'landing.ph.g2.chip' },
  { src: '/images/nutrition.jpg', span: 'lg:col-span-5', height: 'h-[260px]', label: 'landing.ph.g3.label', sub: 'landing.ph.g3.sub', chip: 'landing.ph.g3.chip' },
  { src: '/images/recovery.jpg', span: 'lg:col-span-7', height: 'h-[260px]', label: 'landing.ph.g4.label', sub: 'landing.ph.g4.sub', chip: 'landing.ph.g4.chip' },
];

const MOMENTS: TKey[] = ['landing.marquee.1', 'landing.marquee.2', 'landing.marquee.3', 'landing.marquee.4', 'landing.marquee.5', 'landing.marquee.6'];
const DEMO_EXERCISES = ['Back squat', 'Overhead press', 'Barbell row', 'Front squat'];

export const LandingPage = ({
  onGetBlueprint,
  user,
  onLogin,
  onSignup,
  onLogout,
  onOpenPlans,
  onHome,
}: {
  onGetBlueprint: () => void;
  user: User | null;
  onLogin: () => void;
  onSignup: () => void;
  onLogout: () => void;
  onOpenPlans: () => void;
  onHome: () => void;
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [paying, setPaying] = React.useState<string | null>(null);
  const [payError, setPayError] = React.useState(false);
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);
  const { t, lang } = useI18n();
  const pt = (text: string) => planText(lang, text);

  const navLinks: { href: string; key: TKey }[] = [
    { href: '#features', key: 'nav.features' },
    { href: '#how-it-works', key: 'nav.how' },
    { href: '#preview', key: 'nav.preview' },
    { href: '#pricing', key: 'nav.pricing' },
    { href: '#faq', key: 'nav.faq' },
  ];

  const features: { icon: React.ReactNode; title: TKey; desc: TKey }[] = [
    { icon: <Activity className="text-lime-700" size={22} />, title: 'landing.features.f1.title', desc: 'landing.features.f1.desc' },
    { icon: <Zap className="text-cyan-700" size={22} />, title: 'landing.features.f2.title', desc: 'landing.features.f2.desc' },
    { icon: <ShieldCheck className="text-lime-700" size={22} />, title: 'landing.features.f3.title', desc: 'landing.features.f3.desc' },
    { icon: <Download className="text-cyan-700" size={22} />, title: 'landing.features.f4.title', desc: 'landing.features.f4.desc' },
    { icon: <Sparkles className="text-lime-700" size={22} />, title: 'landing.features.f5.title', desc: 'landing.features.f5.desc' },
    { icon: <Check className="text-cyan-700" size={22} />, title: 'landing.features.f6.title', desc: 'landing.features.f6.desc' },
  ];

  const steps: { step: string; title: TKey; desc: TKey; image: string }[] = [
    { step: '01', title: 'landing.how.s1.title', desc: 'landing.how.s1.desc', image: '/images/running.jpg' },
    { step: '02', title: 'landing.how.s2.title', desc: 'landing.how.s2.desc', image: '/images/strength.jpg' },
    { step: '03', title: 'landing.how.s3.title', desc: 'landing.how.s3.desc', image: '/images/recovery.jpg' },
  ];

  const faqs: { q: TKey; a: TKey }[] = [
    { q: 'landing.faq.q1', a: 'landing.faq.a1' },
    { q: 'landing.faq.q2', a: 'landing.faq.a2' },
    { q: 'landing.faq.q3', a: 'landing.faq.a3' },
    { q: 'landing.faq.q4', a: 'landing.faq.a4' },
    { q: 'landing.faq.q5', a: 'landing.faq.a5' },
  ];

  const stats: { value: TKey; label: TKey }[] = [
    { value: 'landing.stats.1.value', label: 'landing.stats.1.label' },
    { value: 'landing.stats.2.value', label: 'landing.stats.2.label' },
    { value: 'landing.stats.3.value', label: 'landing.stats.3.label' },
    { value: 'landing.stats.4.value', label: 'landing.stats.4.label' },
  ];

  const tiers = PLANS;
  const fmt = (n: number) => money(n, lang);

  const buy = async (id: PlanId) => {
    setPayError(false);
    if (!user) {
      onGetBlueprint();
      return;
    }
    setPaying(id);
    const res = await startCheckout(id);
    setPaying(null);
    if (res.url) window.location.href = res.url;
    else setPayError(true);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 selection:bg-[#B6FF3C] selection:text-black relative overflow-x-clip">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-gradient-to-r from-[rgba(101,163,13,0.10)] to-[rgba(14,116,144,0.10)] blur-[120px] pointer-events-none" />

      {/* nav */}
      <nav className="sticky top-0 z-50 glass-panel border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <button
          onClick={() => (user ? onHome() : window.scrollTo({ top: 0, behavior: 'smooth' }))}
          className="flex items-center shrink-0 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          aria-label={user ? t('nav.dashboard') : 'TrainWise — top of page'}
        >
          <Logo size={26} />
        </button>
        <div className="hidden md:flex items-center gap-8 text-sm text-slate-700 font-medium">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} className="hover:text-lime-700 transition-colors">
              {t(l.key)}
            </a>
          ))}
        </div>
        <div className="hidden md:flex items-center gap-3">
          <LanguageToggle />
          {user ? (
            <>
              <button
                onClick={onOpenPlans}
                className="flex items-center gap-2 px-3 py-2 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 max-w-[190px] hover:border-lime-500/60 hover:bg-slate-50 transition-all"
              >
                <Avatar label={user.name || user.email} size={20} />
                <span className="truncate">{user.name || user.email}</span>
              </button>
              <button
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-100 transition-all"
              >
                <LogOut size={14} /> {t('nav.logout')}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onLogin}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-100 transition-all"
              >
                <LogIn size={14} /> {t('nav.login')}
              </button>
              <button
                onClick={onSignup}
                className="px-4 py-2.5 rounded-full border border-slate-300 text-slate-900 font-semibold text-sm hover:bg-slate-100 transition-all"
              >
                {t('nav.signup')}
              </button>
            </>
          )}
          <button
            onClick={onGetBlueprint}
            className="px-5 py-2.5 rounded-full bg-[#B6FF3C] text-black font-semibold text-sm hover:shadow-[0_8px_24px_rgba(101,163,13,0.35)] transition-all transform hover:-translate-y-0.5"
          >
            {t('nav.get')}
          </button>
        </div>
        <button
          className="md:hidden text-slate-900"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {mobileMenuOpen && (
        <div className="md:hidden glass-panel border-b border-slate-200 px-6 py-6 flex flex-col gap-4">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setMobileMenuOpen(false)} className="text-slate-700">
              {t(l.key)}
            </a>
          ))}
          <LanguageToggle className="self-start" />
          {user ? (
            <>
              <button
                onClick={() => { setMobileMenuOpen(false); onOpenPlans(); }}
                className="w-full py-3 rounded-full bg-slate-100 border border-slate-200 text-slate-900 font-semibold text-sm inline-flex items-center justify-center gap-2 mt-2"
              >
                <Avatar label={user.name || user.email} size={18} /> {t('nav.dashboard')}
              </button>
              <button
                onClick={() => { setMobileMenuOpen(false); onLogout(); }}
                className="w-full py-3 rounded-full border border-slate-200 text-slate-700 font-semibold text-sm inline-flex items-center justify-center gap-2"
              >
                <LogOut size={14} /> {t('nav.logout')}
              </button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3 mt-2">
              <button
                onClick={() => { setMobileMenuOpen(false); onLogin(); }}
                className="py-3 rounded-full border border-slate-200 text-slate-700 font-semibold text-sm inline-flex items-center justify-center gap-2"
              >
                <LogIn size={14} /> {t('nav.login')}
              </button>
              <button
                onClick={() => { setMobileMenuOpen(false); onSignup(); }}
                className="py-3 rounded-full border border-slate-300 text-slate-900 font-semibold text-sm"
              >
                {t('nav.signup')}
              </button>
            </div>
          )}
          <button
            onClick={() => { setMobileMenuOpen(false); onGetBlueprint(); }}
            className="w-full py-3 rounded-full bg-[#B6FF3C] text-black font-semibold text-center"
          >
            {t('nav.get')}
          </button>
        </div>
      )}

      {/* hero */}
      <header className="relative pt-14 pb-20 lg:pt-20 lg:pb-24 px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6 z-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-lime-500/40 bg-lime-50 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-lime-800">
            <Sparkles size={12} /> {t('landing.badge')}
          </span>
          <h1 className="text-5xl sm:text-6xl lg:text-[4.4rem] font-extrabold tracking-tight leading-[1.02]">
            {t('landing.hero.t1')} <br />
            <span className="text-gradient-lime italic">{t('landing.hero.t2')}</span>
          </h1>
          <p className="text-[17px] text-slate-600 max-w-xl leading-relaxed">{t('landing.hero.sub')}</p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button
              onClick={onGetBlueprint}
              className="px-7 py-3.5 rounded-full bg-[#B6FF3C] text-black font-bold text-[15px] hover:shadow-[0_10px_30px_rgba(101,163,13,0.4)] transition-all flex items-center justify-center gap-2.5 transform hover:-translate-y-0.5"
            >
              {t('landing.hero.cta')} <ArrowRight size={17} />
            </button>
            <a
              href="#preview"
              className="px-7 py-3.5 rounded-full glass-panel border border-slate-200 text-slate-900 font-semibold text-[15px] hover:bg-slate-100 transition-all text-center"
            >
              {t('landing.hero.sample')}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-[11.5px] text-slate-600 font-medium">
            <div className="flex items-center gap-1.5"><Check size={14} className="text-lime-700" /> {t('landing.hero.check1')}</div>
            <div className="flex items-center gap-1.5"><Check size={14} className="text-lime-700" /> {t('landing.hero.check2')}</div>
            <div className="flex items-center gap-1.5"><Check size={14} className="text-lime-700" /> {t('landing.hero.check3')}</div>
          </div>
        </div>

        <div className="lg:col-span-6 relative flex items-center justify-center">
          <div className="absolute w-[380px] h-[380px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="glass-panel w-full h-[420px] rounded-[26px] relative overflow-hidden flex items-center justify-center border border-slate-200 shadow-[0_40px_80px_-60px_rgba(15,23,42,0.5)]">
            <Suspense fallback={<div className="text-slate-500 animate-pulse">…</div>}>
              <HeroScene />
            </Suspense>
            <div className="absolute top-5 left-5 glass-panel px-3.5 py-2 rounded-2xl border border-slate-200 flex items-center gap-2.5 shadow-lg">
              <div className="w-2 h-2 rounded-full bg-[#B6FF3C] animate-ping" />
              <div>
                <p className="text-[9px] text-slate-600 uppercase tracking-wider font-semibold">{t('landing.float1.label')}</p>
                <p className="text-[12px] font-bold text-slate-900">{t('landing.float1.value')}</p>
              </div>
            </div>
            <div className="absolute bottom-5 right-5 glass-panel px-3.5 py-2 rounded-2xl border border-slate-200 flex items-center gap-2.5 shadow-lg">
              <div className="w-7 h-7 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-700 font-bold text-[10px]">kcal</div>
              <div>
                <p className="text-[9px] text-slate-600 uppercase tracking-wider font-semibold">{t('landing.float2.label')}</p>
                <p className="text-[12px] font-bold text-slate-900">{t('landing.float2.value')}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* trust + marquee */}
      <section aria-label={t('landing.trust')} className="border-y border-slate-200 bg-[#FBFCF8] py-6">
        <p className="px-6 text-center text-[10.5px] font-bold uppercase tracking-[0.22em] text-slate-500">{t('landing.trust')}</p>
        <div className="relative mt-4 overflow-hidden">
          <div className="flex w-max animate-marquee gap-2.5">
            {[...MOMENTS, ...MOMENTS].map((key, index) => (
              <span
                key={`${key}-${index}`}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[11.5px] font-semibold text-slate-600"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#B6FF3C]" />
                {t(key)}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* features */}
      <section id="features" className="py-24 px-6 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-lime-700">{t('landing.eyebrow.system')}</p>
          <h2 className="section-title">{t('landing.features.title')}</h2>
          <p className="text-slate-600 text-[15px]">{t('landing.features.sub')}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <div key={i} className="glass-card p-6 rounded-2xl border border-slate-200 space-y-3 transition-transform hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-200">
                {f.icon}
              </div>
              <h3 className="text-[15.5px] font-bold text-slate-900">{t(f.title)}</h3>
              <p className="text-slate-600 text-[13px] leading-relaxed">{t(f.desc)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section id="how-it-works" className="py-24 px-6 max-w-7xl mx-auto border-t border-slate-200">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-lime-700">{t('landing.eyebrow.how')}</p>
          <h2 className="section-title">{t('landing.how.title')}</h2>
          <p className="text-slate-600">{t('landing.how.sub')}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {steps.map((s, i) => (
            <div key={i} className="relative rounded-[22px] border border-slate-200 bg-white">
              <div className="p-2.5 pb-0">
                <Tilt3D max={11} baseX={6} baseY={-9} radius={18} idle={false}>
                  <div className="tw-photo h-44 w-full">
                    <img src={s.image} alt="" loading="lazy" decoding="async" />
                    <span className="tw-photo-scrim" aria-hidden="true" />
                    <span className="tw-photo-shadow" aria-hidden="true" />
                    <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-700">
                      {s.step}
                    </span>
                  </div>
                </Tilt3D>
              </div>
              <div className="p-5">
                <h3 className="text-[16px] font-bold text-slate-900">{t(s.title)}</h3>
                <p className="mt-1.5 text-slate-600 text-[12.5px] leading-relaxed">{t(s.desc)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3D photo gallery */}
      <section id="moments" className="py-24 px-6 max-w-7xl mx-auto border-t border-slate-200">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end mb-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-lime-700">{t('landing.gallery.kicker')}</p>
            <h2 className="section-title">{t('landing.gallery.title')}</h2>
          </div>
          <p className="text-slate-600 text-[13.5px] max-w-[280px] leading-relaxed">{t('landing.gallery.sub')}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5">
          {GALLERY.map((shot, index) => (
            <div key={shot.src} className={shot.span}>
              <Tilt3D max={10} baseX={index % 2 === 0 ? 8 : -6} baseY={index % 2 === 0 ? -10 : 9} radius={20} idle={false}>
                <div className={`tw-photo ${shot.height}`}>
                  <img src={shot.src} alt={t(shot.label)} loading="lazy" decoding="async" />
                  <span className="tw-photo-scrim" aria-hidden="true" />
                  <span className="tw-photo-shadow" aria-hidden="true" />

                  <div className="absolute inset-x-4 bottom-4 z-10">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B6FF3C]">{t(shot.label)}</p>
                    <p className="mt-1 text-[13.5px] leading-snug text-white/85">{t(shot.sub)}</p>
                  </div>

                  <div className="tw-chip tw-float tw-depth-2" style={{ top: 14, left: 14 }}>
                    <span className="tw-chip-dot">
                      <Activity size={12} />
                    </span>
                    <span>{t(shot.chip)}</span>
                  </div>
                </div>
              </Tilt3D>
            </div>
          ))}
        </div>
      </section>

      {/* preview */}
      <section id="preview" className="py-24 px-6 max-w-7xl mx-auto border-t border-slate-200">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-lime-700">{t('landing.eyebrow.deliverable')}</p>
            <h2 className="mt-3 section-title">{t('landing.preview.title')}</h2>
            <p className="mt-3 text-slate-600 text-[14.5px] leading-relaxed">{t('landing.preview.sub')}</p>
            <ul className="mt-5 space-y-2.5">
              {(['landing.preview.b1', 'landing.preview.b2', 'landing.preview.b3'] as TKey[]).map((key) => (
                <li key={key} className="flex items-start gap-2.5 text-[13px] text-slate-700">
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#B6FF3C]">
                    <Check size={11} className="text-black" />
                  </span>
                  {t(key)}
                </li>
              ))}
            </ul>
            <button onClick={onGetBlueprint} className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#B6FF3C] text-black font-bold text-[13px] hover:shadow-[0_10px_30px_rgba(101,163,13,0.35)]">
              {t('landing.preview.cta')} <ArrowRight size={15} />
            </button>
          </div>

          {/* app mock */}
          <div className="glass-card rounded-[22px] border border-slate-200 p-4 shadow-[0_30px_60px_-50px_rgba(15,23,42,0.6)]">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Logo size={18} />
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Body blueprint</span>
              </div>
              <span className="text-[10px] font-semibold text-slate-500">{t('landing.preview.badge')}</span>
            </div>
            <p className="mt-3 text-[13px] font-bold text-slate-900">{t('landing.preview.doc')}</p>
            <div className="mt-2 flex gap-1.5 text-[10.5px] font-semibold text-slate-500">
              {t('landing.preview.tabs').split('·').map((tab, i) => (
                <span
                  key={tab}
                  className={`rounded-full px-2.5 py-1 ${i === 0 ? 'bg-slate-900 text-white' : 'bg-slate-100'}`}
                >
                  {tab.trim()}
                </span>
              ))}
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {[
                { label: t('landing.preview.split'), value: pt('Upper / lower × 4'), sub: pt('Strength') },
                { label: t('landing.preview.kcal'), value: '2 840', sub: 'kcal · P 195 g' },
                { label: t('landing.preview.recovery'), value: '7 h 30', sub: pt('Deload + re-test') },
              ].map((tile) => (
                <div key={tile.label} className="rounded-xl bg-slate-50 p-2.5">
                  <p className="text-[9px] uppercase tracking-[0.1em] text-slate-500">{tile.label}</p>
                  <p className="mt-0.5 text-[12px] font-bold text-slate-900">{tile.value}</p>
                  <p className="text-[9.5px] text-slate-500">{tile.sub}</p>
                </div>
              ))}
            </div>
            <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-100">
              {DEMO_EXERCISES.map((name, index) => (
                <li key={name} className="flex items-center justify-between px-3 py-2 text-[11.5px]">
                  <span className="font-semibold text-slate-800">{pt(name)}</span>
                  <span className="text-slate-500">{['4 × 6–8', '3 × 8–10', '4 × 8–10', '3 × 10–12'][index]}</span>
                  <span className="font-mono text-[10.5px] text-slate-400">RPE {['8', '7.5', '8', '9'][index]}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* stats */}
      <section aria-label={t('landing.eyebrow.system')} className="border-y border-slate-200 bg-[#FBFCF8] py-10 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-2 gap-6 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">{t(stat.value)}</p>
              <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">{t(stat.label)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* pricing */}
      <section id="pricing" className="py-24 px-6 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-lime-700">{t('landing.eyebrow.pricing')}</p>
          <h2 className="section-title">{t('landing.pricing.title')}</h2>
          <p className="text-slate-600">{t('landing.pricing.sub')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
          {tiers.map((tier) => (
            <div
              key={tier.id}
              className={`relative flex flex-col rounded-[22px] p-6 ${
                tier.popular
                  ? 'border border-lime-500 bg-white shadow-[0_30px_60px_-45px_rgba(101,163,13,0.65)] md:-mt-4'
                  : 'border border-slate-200 bg-white/70'
              }`}
            >
              {tier.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#B6FF3C] px-3.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-black">
                  {t('landing.pricing.popular')}
                </div>
              )}
              <h3 className="text-[16px] font-bold text-slate-900">{t(tier.nameKey)}</h3>
              <p className="mt-1 min-h-[34px] text-[11.5px] leading-snug text-slate-500">{t(tier.descKey)}</p>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-display text-[30px] font-extrabold text-slate-900">{fmt(tier.amount)}</span>
                <span className="text-[11px] font-semibold text-slate-500">FCFA</span>
                <span className="text-[10.5px] text-slate-400">{t('landing.pricing.period')}</span>
              </div>
              <ul className="mt-4 flex-1 space-y-2">
                {tier.featureKeys.map((key) => (
                  <li key={key} className="flex items-start gap-2 text-[12px] leading-snug text-slate-600">
                    <Check size={13} className="mt-0.5 shrink-0 text-lime-700" />
                    {t(key)}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => buy(tier.id)}
                disabled={paying === tier.id}
                className={`mt-5 w-full rounded-full py-3 text-[12.5px] font-bold transition-all disabled:opacity-60 ${
                  tier.popular
                    ? 'bg-[#B6FF3C] text-black hover:shadow-[0_10px_26px_rgba(101,163,13,0.4)]'
                    : 'border border-slate-200 bg-white text-slate-900 hover:bg-slate-50'
                }`}
              >
                {paying === tier.id
                  ? t('landing.pricing.redirecting')
                  : user
                    ? t('landing.pricing.pay', { price: `${fmt(tier.amount)} FCFA` })
                    : t('landing.pricing.cta')}
              </button>
            </div>
          ))}
        </div>
        {payError && <p className="mt-4 text-center text-[12px] text-rose-600">{t('landing.pricing.payError')}</p>}
        <p className="mt-5 text-center text-[11px] text-slate-500">{t('landing.pricing.note')}</p>
      </section>

      {/* faq */}
      <section id="faq" className="py-24 px-6 border-t border-slate-200">
        <div className="max-w-3xl mx-auto">
          <div className="text-center space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-lime-700">{t('landing.eyebrow.faq')}</p>
            <h2 className="section-title">{t('landing.faq.title')}</h2>
          </div>
          <div className="mt-8 divide-y divide-slate-200 rounded-[22px] border border-slate-200 bg-white">
            {faqs.map((item, index) => {
              const open = openFaq === index;
              return (
                <div key={item.q}>
                  <button
                    onClick={() => setOpenFaq(open ? null : index)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left"
                  >
                    <span className="text-[13px] font-semibold text-slate-900">{t(item.q)}</span>
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}>
                      <ChevronDown size={13} />
                    </span>
                  </button>
                  {open && <p className="px-5 pb-4 text-[12.5px] leading-relaxed text-slate-600">{t(item.a)}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* final cta */}
      <section className="px-6 pb-20 pt-8">
        <div className="mx-auto max-w-5xl rounded-[28px] px-6 py-14 text-center text-white sm:px-12" style={{ background: "#0E1A16" }}>
          <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-[2.6rem]">
            {t('landing.final.title1')}
            <br />
            <span className="text-gradient-lime-bright italic">{t('landing.final.title2')}</span>
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[13.5px] text-white/70">{t('landing.final.sub')}</p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              onClick={onGetBlueprint}
              className="inline-flex items-center gap-2 rounded-full bg-[#B6FF3C] px-6 py-3 text-[13.5px] font-bold text-black hover:shadow-[0_10px_30px_rgba(182,255,60,0.3)]"
            >
              {t('landing.hero.cta')} <ArrowRight size={15} />
            </button>
            <a href="#features" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-[13.5px] font-semibold text-white hover:bg-white/10">
              {t('landing.final.secondary')}
            </a>
          </div>
        </div>
      </section>

      {/* footer */}
      <footer className="border-t border-slate-200 px-6 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Logo size={20} />
          <div className="flex flex-wrap items-center justify-center gap-5 text-[11.5px] text-slate-500">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} className="hover:text-slate-900">
                {t(l.key)}
              </a>
            ))}
            <span className="text-slate-300">·</span>
            <span>© {new Date().getFullYear()} TrainWise</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
