import React, { Suspense, useState } from 'react';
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
  Sparkle,
} from 'lucide-react';
import { startCheckout, type User } from '../lib/api';
import { PLANS, money, type PlanId } from '../lib/plans';
import { planText, LanguageToggle, useI18n, type TKey } from '../i18n';
import '../landing3.css';

// three.js is ~600 kB and only the sculpture needs it — keep it off first paint.
const HeroScene = React.lazy(() =>
  import('../three/HeroScene').then((m) => ({ default: m.HeroScene }))
);

const PHOTOS = [
  { src: '/images/strength.jpg', label: 'landing.ph.g1.label', sub: 'landing.ph.g1.sub', chip: 'landing.ph.g1.chip' },
  { src: '/images/running.jpg', label: 'landing.ph.g2.label', sub: 'landing.ph.g2.sub', chip: 'landing.ph.g2.chip' },
  { src: '/images/nutrition.jpg', label: 'landing.ph.g3.label', sub: 'landing.ph.g3.sub', chip: 'landing.ph.g3.chip' },
  { src: '/images/recovery.jpg', label: 'landing.ph.g4.label', sub: 'landing.ph.g4.sub', chip: 'landing.ph.g4.chip' },
] as const;

const START_POINTS = [
  { id: 'debutant', num: '01', title: 'camp.h1', sub: 'camp.h1.sub' },
  { id: 'intermediaire', num: '02', title: 'camp.h2', sub: 'camp.h2.sub' },
  { id: 'avance', num: '03', title: 'camp.h3', sub: 'camp.h3.sub' },
] as const;

/** Faits produit, pas de chiffres inventés : ils viennent du moteur lui-même. */
const HERO_FACTS = [
  { value: '12', label: 'hero3.fact.weeks' },
  { value: '3', label: 'hero3.fact.levels' },
  { value: '4', label: 'hero3.fact.blocks' },
  { value: '0', label: 'hero3.fact.sub' },
] as const;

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [motion, setMotion] = useState(true);
  const [start, setStart] = useState(0);
  const [paying, setPaying] = useState<string | null>(null);
  const [payError, setPayError] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const { t, lang } = useI18n();
  const pt = (text: string) => planText(lang, text);

  const navLinks = [
    { href: '#features', label: t('nav.features') },
    { href: '#how-it-works', label: t('nav.how') },
    { href: '#preview', label: t('nav.preview') },
    { href: '#pricing', label: t('nav.pricing') },
    { href: '#faq', label: t('nav.faq') },
  ];

  const features: { icon: React.ReactNode; title: string; desc: string }[] = [
    { icon: <Activity size={17} />, title: t('landing.features.f1.title'), desc: t('landing.features.f1.desc') },
    { icon: <Zap size={17} />, title: t('landing.features.f2.title'), desc: t('landing.features.f2.desc') },
    { icon: <ShieldCheck size={17} />, title: t('landing.features.f3.title'), desc: t('landing.features.f3.desc') },
    { icon: <Download size={17} />, title: t('landing.features.f4.title'), desc: t('landing.features.f4.desc') },
    { icon: <Sparkles size={17} />, title: t('landing.features.f5.title'), desc: t('landing.features.f5.desc') },
    { icon: <Check size={17} />, title: t('landing.features.f6.title'), desc: t('landing.features.f6.desc') },
  ];

  const steps = [
    { step: '1', title: t('landing.how.s1.title'), desc: t('landing.how.s1.desc'), image: '/images/step-1.jpg' },
    { step: '2', title: t('landing.how.s2.title'), desc: t('landing.how.s2.desc'), image: '/images/step-2.jpg' },
    { step: '3', title: t('landing.how.s3.title'), desc: t('landing.how.s3.desc'), image: '/images/step-3.jpg' },
  ];

  const faqs = [
    { q: t('landing.faq.q1'), a: t('landing.faq.a1') },
    { q: t('landing.faq.q2'), a: t('landing.faq.a2') },
    { q: t('landing.faq.q3'), a: t('landing.faq.a3') },
    { q: t('landing.faq.q4'), a: t('landing.faq.a4') },
    { q: t('landing.faq.q5'), a: t('landing.faq.a5') },
  ];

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
    <div className="tw3">
      {/* ── nav ─────────────────────────────────────────────── */}
      <nav className="tw3-nav">
        <button className="tw3-brand" onClick={onHome} aria-label="TrainWise">
          <Logo size={22} />
        </button>

        <div className="tw3-navlinks">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </div>

        <div className="tw3-nav-right">
          <div className="tw3-controls">
            <LanguageToggle />
            <button
              className="tw3-ico"
              onClick={() => setMotion((m) => !m)}
              aria-label={motion ? t('camp.motion.off') : t('camp.motion.on')}
              title={t('camp.motion')}
            >
              {motion ? <Sparkle size={15} /> : <Sparkles size={15} />}
            </button>
            <button
              className="tw3-ico tw3-nav-login"
              onClick={user ? onLogout : onLogin}
              aria-label={user ? t('nav.logout') : t('nav.login')}
              title={user ? t('nav.logout') : t('nav.login')}
            >
              {user ? <LogOut size={15} /> : <LogIn size={15} />}
            </button>
            <button className="tw3-ico tw3-nav-menu" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu" aria-expanded={menuOpen}>
              {menuOpen ? <X size={15} /> : <Menu size={15} />}
            </button>
          </div>

          {user ? (
            <button className="tw3-ghost tw3-sm" onClick={onOpenPlans} title={user.name || user.email}>
              <Avatar label={user.name || user.email} size={18} />
              <span style={{ maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.name || user.email}
              </span>
            </button>
          ) : (
            <button className="tw3-btn tw3-sm tw3-nav-cta" onClick={onGetBlueprint}>
              {t('nav.get')}
              <ArrowRight size={14} />
            </button>
          )}
        </div>

        {menuOpen && (
          <div className="tw3-sheet">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setMenuOpen(false)}>
                {l.label}
              </a>
            ))}
            <div className="tw3-sheet-row">
              {!user && (
                <button className="tw3-ghost tw3-sm" onClick={() => { setMenuOpen(false); onLogin(); }}>
                  {t('nav.login')}
                </button>
              )}
              <button className="tw3-ghost tw3-sm" onClick={() => { setMenuOpen(false); onSignup(); }}>
                {t('nav.signup')}
              </button>
              <button className="tw3-btn tw3-sm" onClick={() => { setMenuOpen(false); onGetBlueprint(); }}>
                {t('nav.get')}
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* ── hero plein écran ────────────────────────────────── */}
      <header className="tw3-hero">
        <img
          className="tw3-hero-img"
          src="/images/hero-stadium.jpg"
          alt=""
          width="2400"
          height="1350"
          fetchPriority="high"
          decoding="async"
        />

        <div className="tw3-hero-inner">
          <p className="tw3-eyebrow">
            <i /> {t('hero3.eyebrow')}
          </p>

          <h1 className="tw3-word">
            {t('hero3.word')}
            <br />
            <em>{t('hero3.word2')}</em>
          </h1>

          <p className="tw3-hero-copy">{t('hero3.lead')}</p>

          <div className="tw3-hero-actions">
            <button className="tw3-btn" onClick={onGetBlueprint}>
              {t('hero3.cta')}
              <ArrowRight size={15} />
            </button>
            <a className="tw3-ghost" href="#preview">
              {t('camp.sample')}
            </a>
          </div>

          <div className="tw3-hero-meta">
            <span>{t('hero3.meta1')}</span>
            <span>{t('hero3.meta2')}</span>
            <span>
              <span>{t('hero3.meta3')}</span>
            </span>
          </div>
        </div>

        <span className="tw3-scroll" aria-hidden="true">
          <span />
        </span>
      </header>

      {/* ── bienvenue + chiffres ────────────────────────────── */}
      <section className="tw3-band tw3-band--tight">
        <div className="tw3-wrap tw3-welcome">
          <div>
            <span className="tw3-kicker">{t('camp.kicker')}</span>
            <h2 className="tw3-h2">{t('camp.title')}</h2>
            <p className="tw3-lead">{t('camp.lead')}</p>
            <div className="tw3-hero-actions">
              <button className="tw3-btn" onClick={onGetBlueprint}>
                {t('camp.cta')}
                <ArrowRight size={15} />
              </button>
              <button className="tw3-ghost" onClick={onGetBlueprint}>
                {t('camp.sample')}
              </button>
            </div>
          </div>

          <div className="tw3-stats">
            {HERO_FACTS.map((f) => (
              <div className="tw3-stat" key={f.label}>
                <b>{f.value}</b>
                <span>{t(f.label as TKey)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── point de départ ─────────────────────────────────── */}
      <section className="tw3-band tw3-dark tw3-zig">
        <div className="tw3-wrap">
          <div className="tw3-head">
            <div>
              <span className="tw3-kicker">{t('camp.choose')}</span>
              <h2 className="tw3-h2">{t('landing.eyebrow.system')}</h2>
            </div>
            <p className="tw3-lead">{t('camp.note')}</p>
          </div>

          <div className="tw3-starts">
            {START_POINTS.map((s, i) => (
              <button
                key={s.id}
                className="tw3-start"
                data-on={start === i}
                onClick={() => setStart(i)}
                aria-pressed={start === i}
              >
                <span className="tw3-start-num">{s.num}</span>
                <b>{t(s.title as TKey)}</b>
                <small>{t(s.sub as TKey)}</small>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── fonctionnalités ─────────────────────────────────── */}
      <section className="tw3-band" id="features">
        <div className="tw3-wrap">
          <div className="tw3-head">
            <div>
              <span className="tw3-kicker">{t('nav.features')}</span>
              <h2 className="tw3-h2">{t('landing.features.title')}</h2>
            </div>
            <p className="tw3-lead">{t('landing.features.sub')}</p>
          </div>

          <div className="tw3-grid tw3-grid--3">
            {features.map((f) => (
              <article className="tw3-card" key={f.title}>
                <span className="tw3-badge">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── comment ça marche ───────────────────────────────── */}
      <section className="tw3-band" id="how-it-works">
        <div className="tw3-wrap">
          <div className="tw3-head">
            <div>
              <span className="tw3-kicker">{t('landing.eyebrow.how')}</span>
              <h2 className="tw3-h2">{t('landing.how.title')}</h2>
            </div>
            <p className="tw3-lead">{t('landing.how.sub')}</p>
          </div>

          <div className="tw3-grid tw3-grid--3">
            {steps.map((s) => (
              <article className="tw3-card tw3-step" key={s.title}>
                <img src={s.image} alt="" loading="lazy" width="760" height="507" />
                <div className="tw3-step-body">
                  <span className="tw3-step-num">{s.step}</span>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── aperçu : sculpture 3D du plan ───────────────────── */}
      <section className="tw3-band tw3-face tw3-slant-top tw3-slant-bottom" id="preview" data-wm="TRAINWISE">
        <div className="tw3-wrap tw3-preview">
          <div>
            <span className="tw3-kicker">{t('landing.gallery.kicker')}</span>
            <h2 className="tw3-h2">{t('landing.gallery.title')}</h2>
            <p className="tw3-lead">{t('landing.gallery.sub')}</p>
            <p className="tw3-lead" style={{ fontSize: 13.5, opacity: 0.95 }}>
              {t('camp.play')}
            </p>
            <div className="tw3-hero-actions">
              <button className="tw3-btn" onClick={onGetBlueprint}>
                {t('landing.cta.btn')}
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          <div className="tw3-stage">
            <Suspense fallback={null}>
              <HeroScene paused={!motion} />
            </Suspense>
          </div>
        </div>
      </section>

      {/* ── galerie ─────────────────────────────────────────── */}
      <section className="tw3-band">
        <div className="tw3-wrap">
          <div className="tw3-grid tw3-grid--4">
            {PHOTOS.map((p) => (
              <figure key={p.src} className="tw3-card tw3-photo">
                <img src={p.src} alt="" loading="lazy" width="760" height="507" />
                <figcaption>
                  <span className="tw3-chip">{t(p.chip as TKey)}</span>
                  <h3>{t(p.label as TKey)}</h3>
                  <p>{t(p.sub as TKey)}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ── tarifs ──────────────────────────────────────────── */}
      <section className="tw3-band tw3-dark tw3-slant-top" id="pricing">
        <div className="tw3-wrap">
          <div className="tw3-head">
            <div>
              <span className="tw3-kicker">{t('landing.eyebrow.pricing')}</span>
              <h2 className="tw3-h2">{t('landing.eyebrow.deliverable')}</h2>
            </div>
            <p className="tw3-lead">{pt('Paiement unique · SasPay · accès immédiat après validation.')}</p>
          </div>

          <div className="tw3-prices">
            {PLANS.map((plan) => (
              <article className="tw3-card tw3-price" key={plan.id} data-featured={plan.popular}>
                <span className="tw3-chip">{t(plan.popular ? 'camp.popular' : 'camp.plan')}</span>
                <h3 style={{ fontSize: 19 }}>
                  {t(plan.nameKey)}
                </h3>
                <strong>
                  {money(plan.amount, lang)} <span>FCFA</span>
                </strong>
                <p>{t(plan.descKey)}</p>
                <ul>
                  {plan.featureKeys.map((k) => (
                    <li key={k}>{t(k)}</li>
                  ))}
                </ul>
                <button
                  className={plan.popular ? 'tw3-btn tw3-btn--gold' : 'tw3-ghost'}
                  onClick={() => buy(plan.id)}
                  disabled={paying === plan.id}
                  style={{ marginTop: 'auto' }}
                >
                  {paying === plan.id ? '…' : t('nav.get')}
                  {plan.popular && <ArrowRight size={14} />}
                </button>
              </article>
            ))}
          </div>

          {payError && (
            <p style={{ marginTop: 14, color: '#ffb4b4', fontSize: 12.5 }}>
              Le paiement n’a pas pu démarrer. Réessaie dans un instant.
            </p>
          )}
        </div>
      </section>

      {/* ── faq ─────────────────────────────────────────────── */}
      <section className="tw3-band" id="faq">
        <div className="tw3-wrap">
          <div className="tw3-head">
            <div>
              <span className="tw3-kicker">{t('landing.eyebrow.faq')}</span>
              <h2 className="tw3-h2">{t('landing.faq.title')}</h2>
            </div>
            <p className="tw3-lead">{t('landing.faq.sub')}</p>
          </div>

          <div className="tw3-faq">
            {faqs.map((f, i) => (
              <details key={f.q} open={openFaq === i}>
                <summary
                  onClick={(e) => {
                    e.preventDefault();
                    setOpenFaq(openFaq === i ? -1 : i);
                  }}
                >
                  {f.q}
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── dernier appel ───────────────────────────────────── */}
      <section className="tw3-band tw3-band--tight">
        <div className="tw3-wrap">
          <div className="tw3-final">
            <h2>
              {t('landing.final.title1')} {t('landing.final.title2')}
            </h2>
            <p>{t('landing.final.sub')}</p>
            <button className="tw3-btn" onClick={onGetBlueprint}>
              {t('landing.cta.btn')}
              <ArrowRight size={15} />
            </button>
            <p style={{ fontSize: 11.5, marginBottom: 0 }}>{t('landing.cta.sub')}</p>
          </div>
        </div>
      </section>

      <footer className="tw3-footer">
        <span>© {new Date().getFullYear()} TrainWise</span>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <a href="#faq">{t('landing.footer.contact')}</a>
          <a href="#faq">{t('landing.footer.privacy')}</a>
          <a href="#faq">{t('landing.footer.terms')}</a>
        </div>
      </footer>
    </div>
  );
};
