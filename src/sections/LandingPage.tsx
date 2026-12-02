import React, { Suspense, useState } from 'react';
import { Logo, Avatar } from '../components/Logo';
import {
  ArrowRight,
  ArrowLeft,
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
  Volume2,
  VolumeX,
  Sparkle,
} from 'lucide-react';
import { startCheckout, type User } from '../lib/api';
import { PLANS, money, type PlanId } from '../lib/plans';
import { planText, LanguageToggle, useI18n, type TKey } from '../i18n';
import '../camp.css';

// three.js is ~600 kB and only the diorama needs it — keep it off the first paint.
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
  { id: 'debutant', num: '01', title: 'camp.h1', sub: 'camp.h1.sub', image: '/images/strength.jpg' },
  { id: 'intermediaire', num: '02', title: 'camp.h2', sub: 'camp.h2.sub', image: '/images/running.jpg' },
  { id: 'avance', num: '03', title: 'camp.h3', sub: 'camp.h3.sub', image: '/images/recovery.jpg' },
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
  const [start, setStart] = useState(1);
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
    { icon: <Activity size={18} />, title: t('landing.features.f1.title'), desc: t('landing.features.f1.desc') },
    { icon: <Zap size={18} />, title: t('landing.features.f2.title'), desc: t('landing.features.f2.desc') },
    { icon: <ShieldCheck size={18} />, title: t('landing.features.f3.title'), desc: t('landing.features.f3.desc') },
    { icon: <Download size={18} />, title: t('landing.features.f4.title'), desc: t('landing.features.f4.desc') },
    { icon: <Sparkles size={18} />, title: t('landing.features.f5.title'), desc: t('landing.features.f5.desc') },
    { icon: <Check size={18} />, title: t('landing.features.f6.title'), desc: t('landing.features.f6.desc') },
  ];

  const steps = [
    { step: '1', title: t('landing.how.s1.title'), desc: t('landing.how.s1.desc'), image: '/images/running.jpg' },
    { step: '2', title: t('landing.how.s2.title'), desc: t('landing.how.s2.desc'), image: '/images/strength.jpg' },
    { step: '3', title: t('landing.how.s3.title'), desc: t('landing.how.s3.desc'), image: '/images/recovery.jpg' },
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

  const shift = (dir: number) => setStart((s) => (s + dir + START_POINTS.length) % START_POINTS.length);

  return (
    <div className="tw2">
      {/* ── nav ─────────────────────────────────────────────── */}
      <nav className="tw2-nav">
        <button className="tw2-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="TrainWise">
          <Logo size={26} />
        </button>

        <div className="tw2-navlinks">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="tw2-pill" role="group" aria-label="Contrôles">
            <LanguageToggle />
            <button
              className="tw2-ico tw2-nav-motion"
              onClick={() => setMotion((m) => !m)}
              aria-label={motion ? 'Couper les animations' : 'Relancer les animations'}
              title={t('camp.motion')}
            >
              {motion ? <Sparkle size={16} /> : <Sparkles size={16} />}
            </button>
            {user ? (
              <button className="tw2-ico tw2-nav-login" onClick={onLogout} aria-label={t('nav.logout')} title={t('nav.logout')}>
                <LogOut size={16} />
              </button>
            ) : (
              <button className="tw2-ico tw2-nav-login" onClick={onLogin} aria-label={t('nav.login')} title={t('nav.login')}>
                <LogIn size={16} />
              </button>
            )}
            <button className="tw2-ico" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu" aria-expanded={menuOpen}>
              {menuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>

          {user ? (
            <button className="tw2-ghost tw2-btn--sm" onClick={onOpenPlans} title={user.name || user.email}>
              <Avatar label={user.name || user.email} size={18} />
              <span style={{ maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.name || user.email}
              </span>
            </button>
          ) : (
            <button className="tw2-btn tw2-btn--sm tw2-nav-cta" onClick={onGetBlueprint}>
              {t('nav.get')}
              <span className="tw2-btn-dot">
                <ArrowRight size={12} />
              </span>
            </button>
          )}
        </div>
      </nav>

      {menuOpen && (
        <div style={{ padding: '14px 20px', display: 'grid', gap: 10, background: '#f7efe2', borderBottom: '1px solid rgba(75,51,34,0.16)' }}>
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setMenuOpen(false)} style={{ color: '#4b3322', fontSize: 13.5, textDecoration: 'none' }}>
              {l.label}
            </a>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            <LanguageToggle />
            {!user && (
              <button className="tw2-ghost tw2-btn--sm" onClick={() => { setMenuOpen(false); onLogin(); }}>
                {t('nav.login')}
              </button>
            )}
            <button className="tw2-ghost tw2-btn--sm" onClick={onSignup}>
              {t('nav.signup')}
            </button>
            <button className="tw2-btn tw2-btn--sm tw2-nav-cta" onClick={onGetBlueprint}>
              {t('nav.get')}
            </button>
          </div>
        </div>
      )}

      {/* ── diorama hero ────────────────────────────────────── */}
      <header className="tw2-hero">
        <div className="tw2-scene">
          <Suspense fallback={null}>
            <HeroScene paused={!motion} />
          </Suspense>
        </div>

        <div className="tw2-title">
          <h1>
            {t('landing.hero.t1')}
            <br />
            <em>{t('landing.hero.t2')}</em>
          </h1>
          <svg className="tw2-title-strokes" width="220" height="14" viewBox="0 0 220 14" aria-hidden="true">
            <path d="M2 6c52-5 120-5 216 1" stroke="#fffaf0" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.85" />
            <path d="M10 12c48-4 100-4 168 1" stroke="#b6ff3c" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.9" />
          </svg>
        </div>

        <p className="tw2-arrow-note">
          {t('camp.play')}
          <svg width="34" height="30" viewBox="0 0 34 30" aria-hidden="true">
            <path d="M4 2c14 3 22 12 22 24" stroke="#fffaf0" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M19 22l7 5 5-7" stroke="#fffaf0" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </svg>
        </p>
      </header>

      {/* ── torn parchment welcome ──────────────────────────── */}
      <section className="tw2-paper tw2-welcome">
        <span className="tw2-kicker">{t('camp.kicker')}</span>
        <h2 className="tw2-display">{t('camp.title')}</h2>
        <p>{t('camp.lead')}</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="tw2-btn" onClick={onGetBlueprint}>
            {t('camp.cta')}
            <span className="tw2-btn-dot">
              <ArrowRight size={12} />
            </span>
          </button>
          <button className="tw2-ghost" onClick={onGetBlueprint}>
            {t('camp.sample')}
          </button>
        </div>
      </section>

      {/* ── choose your starting point ──────────────────────── */}
      <section className="tw2-choose">
        <h2>{t('camp.choose')}</h2>
        <div className="tw2-row">
          <button className="tw2-arrow" onClick={() => shift(-1)} aria-label={t('camp.prev')}>
            <ArrowLeft size={17} />
          </button>

          {START_POINTS.map((s, i) => (
            <button
              key={s.id}
              className="tw2-hero-card"
              data-on={start === i}
              onClick={() => setStart(i)}
              aria-pressed={start === i}
            >
              <span className="tw2-hero-num">Fig. {s.num}</span>
              <b>{t(s.title as TKey)}</b>
              <small>{t(s.sub as TKey)}</small>
            </button>
          ))}

          <button className="tw2-arrow" onClick={() => shift(1)} aria-label={t('camp.next')}>
            <ArrowRight size={17} />
          </button>
        </div>
        <div className="tw2-dots" aria-hidden="true">
          {START_POINTS.map((s, i) => (
            <i key={s.id} data-on={start === i} />
          ))}
        </div>
        <p className="tw2-note">{t('camp.note')}</p>
      </section>

      {/* ── features ────────────────────────────────────────── */}
      <section className="tw2-section" id="features">
        <div className="tw2-head">
          <div>
            <span className="tw2-kicker">{t('landing.eyebrow.system')}</span>
            <h2 className="tw2-h2">{t('landing.features.title')}</h2>
          </div>
          <p className="tw2-lead">{t('landing.features.sub')}</p>
        </div>
        <div className="tw2-features">
          {features.map((f) => (
            <article className="tw2-card" key={f.title}>
              <span className="tw2-badge">{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── how it works ────────────────────────────────────── */}
      <section className="tw2-section" id="how-it-works">
        <div className="tw2-head">
          <div>
            <span className="tw2-kicker">{t('landing.eyebrow.how')}</span>
            <h2 className="tw2-h2">{t('landing.how.title')}</h2>
          </div>
          <p className="tw2-lead">{t('landing.how.sub')}</p>
        </div>
        <div className="tw2-steps">
          {steps.map((s) => (
            <article className="tw2-card tw2-step" key={s.title}>
              <img src={s.image} alt="" loading="lazy" width="760" height="507" />
              <div className="tw2-step-body">
                <span className="tw2-step-num">{s.step}</span>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── preview / photos ────────────────────────────────── */}
      <section className="tw2-section" id="preview">
        <div className="tw2-head">
          <div>
            <span className="tw2-kicker">{t('landing.gallery.kicker')}</span>
            <h2 className="tw2-h2">{t('landing.gallery.title')}</h2>
          </div>
          <p className="tw2-lead">{t('landing.gallery.sub')}</p>
        </div>
        <div className="tw2-features" style={{ marginTop: 20 }}>
          {PHOTOS.map((p) => (
            <figure key={p.src} className="tw2-card" style={{ margin: 0, padding: 0, overflow: 'hidden' }}>
              <img src={p.src} alt="" loading="lazy" width="760" height="507" style={{ width: '100%', height: 170, objectFit: 'cover', display: 'block' }} />
              <figcaption style={{ padding: '12px 14px 16px' }}>
                <span className="tw2-mono" style={{ color: '#7f5539' }}>{t(p.chip as TKey)}</span>
                <h3 style={{ marginTop: 6 }}>{t(p.label as TKey)}</h3>
                <p>{t(p.sub as TKey)}</p>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="tw2-quote">
          <p>« {t('landing.how.sub')} »</p>
          <div className="tw2-quote-side">{t('landing.features.sub')}</div>
        </div>
      </section>

      {/* ── pricing ─────────────────────────────────────────── */}
      <section className="tw2-section" id="pricing">
        <div className="tw2-head">
          <div>
            <span className="tw2-kicker">{t('landing.eyebrow.pricing')}</span>
            <h2 className="tw2-h2">{t('landing.eyebrow.deliverable')}</h2>
          </div>
          <p className="tw2-lead">{pt('Paiement unique · SasPay · accès immédiat après validation.')}</p>
        </div>

        <div className="tw2-pricing">
          {PLANS.map((plan) => (
            <article className="tw2-card tw2-price" key={plan.id} data-featured={plan.popular}>
              <span className="tw2-mono" style={{ color: '#7f5539' }}>{pt(plan.popular ? 'Le plus choisi' : 'Forfait')}</span>
              <h3 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: 20 }}>{t(plan.nameKey)}</h3>
              <strong>
                {money(plan.amount, lang)} <span style={{ fontSize: 13, fontWeight: 500, color: '#7f5539' }}>FCFA</span>
              </strong>
              <p style={{ marginTop: 0 }}>{t(plan.descKey)}</p>
              <ul>
                {plan.featureKeys.map((k) => (
                  <li key={k}>{t(k)}</li>
                ))}
              </ul>
              <button className={plan.popular ? 'tw2-btn' : 'tw2-ghost'} onClick={() => buy(plan.id)} disabled={paying === plan.id} style={{ marginTop: 'auto' }}>
                {paying === plan.id ? '…' : t('nav.get')}
                {plan.popular && (
                  <span className="tw2-btn-dot">
                    <ArrowRight size={12} />
                  </span>
                )}
              </button>
            </article>
          ))}
        </div>
        {payError && <p style={{ marginTop: 12, color: '#ce3012', fontSize: 12.5 }}>Le paiement n’a pas pu démarrer. Réessaie dans un instant.</p>}
      </section>

      {/* ── faq ─────────────────────────────────────────────── */}
      <section className="tw2-section" id="faq">
        <div className="tw2-head">
          <div>
            <span className="tw2-kicker">{t('landing.eyebrow.faq')}</span>
            <h2 className="tw2-h2">{t('landing.faq.title')}</h2>
          </div>
          <p className="tw2-lead">{t('landing.badge')}</p>
        </div>
        <div className="tw2-faq">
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
      </section>

      {/* ── final ───────────────────────────────────────────── */}
      <section className="tw2-final">
        <h2>
          {t('landing.final.title1')} {t('landing.final.title2')}
        </h2>
        <p>{t('landing.final.sub')}</p>
        <button className="tw2-btn" onClick={onGetBlueprint}>
          {t('landing.cta.btn')}
          <span className="tw2-btn-dot">
            <ArrowRight size={12} />
          </span>
        </button>
        <p style={{ fontSize: 11.5, opacity: 0.66 }}>{t('landing.cta.sub')}</p>
      </section>

      <footer className="tw2-footer">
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
