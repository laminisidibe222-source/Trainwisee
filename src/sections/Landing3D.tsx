import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import type { User } from '../lib/api';
import { exp, EXP_CHAPTERS } from '../three/experienceStore';
import '../landingx.css';

/** La scène Three.js (~600 Ko) est chargée après l'overlay : le texte s'affiche tout de suite. */
const Scene = React.lazy(() => import('../three/ExperienceScene'));

type Chapter = { nav: string; kick: string; lines: string[]; text: string };

type Copy = {
  chapters: Chapter[];
  hint: string;
  index: string;
  close: string;
  login: string;
  plan: string;
  loader: string;
  scrollTo?: never;
};

const COPY: Record<'fr' | 'en', Copy> = {
  fr: {
    hint: 'Défiler',
    index: 'Sommaire',
    close: 'Fermer',
    login: 'Se connecter',
    plan: 'Mon programme',
    loader: 'Chargement du moteur',
    chapters: [
      {
        nav: 'Ton corps d’abord',
        kick: 'Le principe',
        lines: ['TON CORPS', 'D’ABORD.'],
        text: 'Ton niveau de départ, ton matériel, tes jours disponibles et ta récupération entrent dans le calcul. Le plan s’adapte à toi — pas l’inverse.',
      },
      {
        nav: 'Le problème',
        kick: 'Le problème',
        lines: ['UN PLAN GÉNÉRIQUE', 'NE TE CONNAÎT PAS.'],
        text: 'Les programmes tout faits ignorent ton niveau, ton matériel et ta récupération. Tu stagnes — ou tu te blesses.',
      },
      {
        nav: 'Le blueprint',
        kick: 'Le blueprint',
        lines: ['LE MOTEUR', 'CONSTRUIT TOUT.'],
        text: '12 semaines découpées en blocs — charge, volume, décharge — séance par séance, avec les charges de départ et la nutrition.',
      },
      {
        nav: 'La progression',
        kick: 'La progression',
        lines: ['CHARGE.', 'DÉCHARGE.', 'RÉPÈTE.'],
        text: 'Chaque bloc a son objectif, et les semaines de décharge sont prévues dès le départ. Ton corps récupère — la progression continue.',
      },
      {
        nav: 'Livré',
        kick: 'Livré',
        lines: ['LE PLAN. LA NUTRITION.', 'LA RÉCUP.'],
        text: 'Tout arrive dans un seul blueprint : séances, objectifs de la semaine, nutrition et récupération. Prêt en moins de deux minutes.',
      },
      {
        nav: 'À toi',
        kick: 'À toi',
        lines: ['À TOI', 'DE JOUER.'],
        text: 'Réponds à quelques questions et reçois ton plan complet. Sans carte bancaire, sans abonnement pour commencer.',
      },
    ],
  },
  en: {
    hint: 'Scroll',
    index: 'Index',
    close: 'Close',
    login: 'Log in',
    plan: 'My plan',
    loader: 'Waking the engine',
    chapters: [
      {
        nav: 'Your body first',
        kick: 'The principle',
        lines: ['YOUR BODY', 'COMES FIRST.'],
        text: 'Your starting level, your equipment, the days you can train and your recovery all feed the engine. The plan adapts to you — not the other way round.',
      },
      {
        nav: 'The problem',
        kick: 'The problem',
        lines: ['A GENERIC PLAN', 'DOESN’T KNOW YOU.'],
        text: 'Off-the-shelf programmes ignore your level, your equipment and your recovery. You stall — or you get hurt.',
      },
      {
        nav: 'The blueprint',
        kick: 'The blueprint',
        lines: ['THE ENGINE', 'BUILDS IT ALL.'],
        text: '12 weeks split into blocks — load, volume, deload — session by session, with starting loads and nutrition.',
      },
      {
        nav: 'Progression',
        kick: 'Progression',
        lines: ['LOAD.', 'DELOAD.', 'REPEAT.'],
        text: 'Every block has a job, and deload weeks are planned from day one. Your body recovers — the progress keeps going.',
      },
      {
        nav: 'Delivered',
        kick: 'Delivered',
        lines: ['THE PLAN. THE FUEL.', 'THE RECOVERY.'],
        text: 'Everything lands in one blueprint: sessions, weekly targets, nutrition and recovery. Ready in under two minutes.',
      },
      {
        nav: 'Your move',
        kick: 'Your move',
        lines: ['YOUR MOVE.'],
        text: 'Answer a few questions and get your complete plan. No credit card, no subscription to start.',
      },
    ],
  },
};

const pad = (n: number) => String(n).padStart(2, '0');

/** Ajuste la taille du titre au nombre de caractères (Barlow Condensed ≈ 0,44 em). */
const titleSize = (lines: string[]): React.CSSProperties => {
  const max = Math.max(...lines.map((l) => l.length), 4);
  const vw = Math.min(13, 210 / max);
  const rem = Math.min(8.6, 156 / max);
  return { fontSize: `clamp(2rem, ${vw.toFixed(2)}vw, ${rem.toFixed(2)}rem)` };
};

export const Landing3D = ({
  onGetBlueprint,
  user,
  onLogin,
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
  const { lang, setLang, t } = useI18n();
  const copy = COPY[lang === 'fr' ? 'fr' : 'en'];
  const [state, setState] = useState(0);
  const [ready, setReady] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const cursorRef = useRef<HTMLDivElement>(null);
  const label = (fr: string, en: string) => (lang === 'fr' ? fr : en);

  /* ── classe body + remise en haut au montage ─────────────────────────── */
  useEffect(() => {
    document.body.classList.add('lx-on');
    window.scrollTo(0, 0);
    exp.target = 0;
    exp.smooth = 0;
    exp.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return () => document.body.classList.remove('lx-on');
  }, []);

  /* ── le scroll pilote l'état 0..6 (continu) ──────────────────────────── */
  useEffect(() => {
    const max = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const onScroll = () => {
      const p = Math.min(1, Math.max(0, window.scrollY / max()));
      const st = p * (EXP_CHAPTERS - 1);
      exp.target = st;
      setState(Math.max(0, Math.min(EXP_CHAPTERS - 1, Math.round(st))));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  /* ── pointeur : parallaxe caméra + curseur personnalisé ──────────────── */
  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const onMove = (e: PointerEvent) => {
      exp.px = (e.clientX / window.innerWidth) * 2 - 1;
      exp.py = (e.clientY / window.innerHeight) * 2 - 1;
      const c = cursorRef.current;
      if (c) {
        c.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
        const hot = (e.target as HTMLElement | null)?.closest('button, a, .lx-index');
        c.classList.toggle('is-hot', Boolean(hot));
        c.classList.add('is-live');
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  /* ── filet de sécurité : le loader disparaît même si WebGL échoue ────── */
  useEffect(() => {
    const to = window.setTimeout(() => setReady(true), 7000);
    return () => window.clearTimeout(to);
  }, []);

  const goTo = useCallback((i: number) => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const top = Math.round((i / (EXP_CHAPTERS - 1)) * max);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    setIndexOpen(false);
  }, []);

  const navLabels = [label('Intro', 'Intro'), ...copy.chapters.map((c) => c.nav)];

  return (
    <div className="lx">
      {/* ── scène WebGL plein écran ─────────────────────────────────────── */}
      <div className="lx-stage" aria-hidden="true">
        <Suspense fallback={null}>
          <Scene onReady={() => setReady(true)} />
        </Suspense>
        <div className="lx-scrim" />
        <div className="lx-grain" />
      </div>

      {/* ── barre haute ─────────────────────────────────────────────────── */}
      <header className="lx-top">
        <button
          type="button"
          className="lx-brand"
          onClick={() => {
            goTo(0);
            onHome();
          }}
          aria-label="TrainWise"
        >
          <span className="lx-brand-mark" aria-hidden="true">
            TW
          </span>
          <span className="lx-brand-name">TrainWise</span>
        </button>

        <div className="lx-counter" aria-live="polite" aria-atomic="true">
          <span className="lx-counter-n">{pad(state)}</span>
          <span className="lx-counter-sep">/</span>
          <span className="lx-counter-t">{pad(EXP_CHAPTERS - 1)}</span>
          <span className="lx-counter-bar" aria-hidden="true">
            <i style={{ transform: `scaleX(${state / (EXP_CHAPTERS - 1)})` }} />
          </span>
        </div>

        <div className="lx-top-actions">
          <button
            type="button"
            className="lx-lang"
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            aria-label={label('Changer de langue', 'Change language')}
          >
            {lang === 'fr' ? 'FR' : 'EN'}
          </button>
          {!user && (
            <button type="button" className="lx-link" onClick={onLogin}>
              {copy.login}
            </button>
          )}
          <button type="button" className="lx-pill" onClick={onOpenPlans}>
            {copy.plan} <span aria-hidden="true">→</span>
          </button>
        </div>
      </header>

      {/* ── chapitres ───────────────────────────────────────────────────── */}
      <main className="lx-chapters">
        {/* 00 — intro (hero) */}
        <article className={`lx-ch lx-ch--intro${state === 0 ? ' is-on' : ''}`} aria-hidden={state !== 0}>
          <p className="lx-kick">
            <i aria-hidden="true" /> {t('hero3.eyebrow')}
          </p>
          <h1 className="lx-title lx-title--xl">
            <span className="lx-line">
              <span>{t('hero3.word')}</span>
            </span>
            <span className="lx-line lx-line--volt">
              <span>{t('hero3.word2')}</span>
            </span>
          </h1>
          <p className="lx-copy">{t('hero3.lead')}</p>
          <div className="lx-actions">
            <button type="button" className="lx-cta" onClick={onGetBlueprint}>
              {t('hero3.cta')} <span aria-hidden="true">→</span>
            </button>
            <button type="button" className="lx-ghost" onClick={() => goTo(3)}>
              {t('camp.sample')}
            </button>
          </div>
          <ul className="lx-meta">
            <li>{t('hero3.meta1')}</li>
            <li>{t('hero3.meta2')}</li>
            <li>{t('hero3.meta3')}</li>
          </ul>
        </article>

        {/* 01..06 */}
        {copy.chapters.map((ch, i) => {
          const idx = i + 1;
          const on = state === idx;
          const last = idx === EXP_CHAPTERS - 1;
          return (
            <article key={idx} className={`lx-ch lx-ch--${idx}${on ? ' is-on' : ''}`} aria-hidden={!on}>
              <p className="lx-kick">
                <span aria-hidden="true">{pad(idx)}</span> {ch.kick}
              </p>
              <h2 className="lx-title" style={titleSize(ch.lines)}>
                {ch.lines.map((line, li) => (
                  <span key={li} className={`lx-line${li === 1 ? ' lx-line--volt' : ''}`} style={{ transitionDelay: `${li * 70}ms` }}>
                    <span>{line}</span>
                  </span>
                ))}
              </h2>
              <p className="lx-copy">{ch.text}</p>
              {last && (
                <div className="lx-actions">
                  <button type="button" className="lx-cta" onClick={onGetBlueprint}>
                    {t('hero3.cta')} <span aria-hidden="true">→</span>
                  </button>
                  <button type="button" className="lx-ghost" onClick={onOpenPlans}>
                    {copy.plan}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </main>

      {/* ── indication de scroll ────────────────────────────────────────── */}
      <div className={`lx-hint${state === 0 ? ' is-on' : ''}`} aria-hidden="true">
        <span />
        {copy.hint}
      </div>

      {/* ── sommaire (index des chapitres) ──────────────────────────────── */}
      <nav className={`lx-index${indexOpen ? ' is-open' : ''}`} aria-label={label('Chapitres', 'Chapters')}>
        {indexOpen && (
          <ol className="lx-index-list">
            {navLabels.map((n, i) => (
              <li key={i}>
                <button type="button" className={i === state ? 'is-on' : ''} onClick={() => goTo(i)}>
                  <span aria-hidden="true">{pad(i)}</span> {n}
                </button>
              </li>
            ))}
          </ol>
        )}
        <button type="button" className="lx-index-btn" onClick={() => setIndexOpen((v) => !v)} aria-expanded={indexOpen}>
          {indexOpen ? copy.close : copy.index} <i aria-hidden="true" />
        </button>
      </nav>

      {/* ── curseur personnalisé (pointeur fin) ─────────────────────────── */}
      <div ref={cursorRef} className="lx-cursor" aria-hidden="true" />

      {/* ── hauteur de scroll : 7 états ─────────────────────────────────── */}
      <div className="lx-spacer" aria-hidden="true" />

      {/* ── rideau de chargement ────────────────────────────────────────── */}
      <div className={`lx-loader${ready ? ' is-done' : ''}`} aria-hidden={ready}>
        <div className="lx-loader-in">
          <p className="lx-loader-brand">TRAINWISE</p>
          <span className="lx-loader-bar" aria-hidden="true">
            <i />
          </span>
          <p className="lx-loader-note">{copy.loader}</p>
        </div>
      </div>
    </div>
  );
};
