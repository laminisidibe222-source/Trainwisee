import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, Loader2, Mail, Lock, User as UserIcon, ArrowLeft } from 'lucide-react';
import { login, signup, ApiError, type User } from '../lib/api';
import { Logo } from './Logo';
import { LanguageToggle, useI18n, type TKey } from '../i18n';

type Mode = 'login' | 'signup';

export const AuthPage = ({
  mode: initialMode = 'login',
  onSuccess,
  onBack,
  onForgot,
}: {
  mode?: Mode;
  onSuccess: (user: User) => void;
  onBack: () => void;
  onForgot?: () => void;
}) => {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t, tError } = useI18n();

  const isSignup = mode === 'signup';

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setError(t('auth.err.email'));
      return;
    }
    if (isSignup) {
      if (password.length < 8) return setError(t('auth.err.short'));
      if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
        return setError(t('auth.err.mix'));
      }
    }

    setBusy(true);
    try {
      const res = isSignup ? await signup(trimmed, password, name.trim()) : await login(trimmed, password);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof ApiError ? tError(err.message) : t('auth.err.generic'));
    } finally {
      setBusy(false);
    }
  };

  const strength = (() => {
    if (!password) return 0;
    let s = 0;
    if (password.length >= 8) s++;
    if (password.length >= 12) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^a-zA-Z0-9]/.test(password)) s++;
    return Math.min(s, 4);
  })();

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-white text-slate-900 flex flex-col overflow-x-clip"
    >
      <div className="relative flex-1 flex items-center justify-center px-6 py-10">
        {/* soft aurora wash */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[820px] max-w-none h-[480px] bg-gradient-to-r from-lime-500/10 to-cyan-500/10 blur-[120px] pointer-events-none" />

        <div className="relative z-10 w-full max-w-md">
          <button
            onClick={onBack}
            className="mb-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft size={14} /> {t('auth.back')}
          </button>
          <div className="mb-4 flex justify-end">
            <LanguageToggle />
          </div>

          <div className="glass-card rounded-3xl p-8 sm:p-10 shadow-xl">
            <div className="flex items-center gap-3">
              <Logo size={28} />
            </div>

            <h1 className="mt-6 text-2xl font-bold tracking-tight">
              {isSignup ? t('auth.signup.title') : t('auth.login.title')}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {isSignup ? t('auth.signup.sub') : t('auth.login.sub')}
            </p>

            {/* tabs */}
            <div className="mt-6 grid grid-cols-2 gap-1 p-1 rounded-full bg-slate-100 border border-slate-200">
              {(['login', 'signup'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={`py-2 rounded-full text-sm font-semibold transition-all ${
                    mode === m ? 'bg-white text-slate-900 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m === 'login' ? t('auth.tab.login') : t('auth.tab.signup')}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {isSignup && (
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{t('auth.name')}</span>
                  <div className="mt-2 relative">
                    <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      placeholder={t('auth.namePlaceholder')}
                      className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-3 text-slate-900 placeholder:text-slate-400 focus:border-lime-600 focus:ring-2 focus:ring-lime-600/15 outline-none transition-all"
                    />
                  </div>
                </label>
              )}

              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{t('auth.email')}</span>
                <div className="mt-2 relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                    placeholder="you@example.com"
                    className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-3 text-slate-900 placeholder:text-slate-400 focus:border-lime-600 focus:ring-2 focus:ring-lime-600/15 outline-none transition-all"
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{t('auth.password')}</span>
                <div className="mt-2 relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    required
                    placeholder={isSignup ? t('auth.passwordHint') : '••••••••'}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-11 py-3 text-slate-900 placeholder:text-slate-400 focus:border-lime-600 focus:ring-2 focus:ring-lime-600/15 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? t('auth.hide') : t('auth.show')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {isSignup && password.length > 0 && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-1 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          strength <= 1 ? 'bg-red-400' : strength === 2 ? 'bg-amber-400' : strength === 3 ? 'bg-lime-500' : 'bg-lime-600'
                        }`}
                        style={{ width: `${(strength / 4) * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                      {strength === 0 ? '' : t(`auth.strength.${strength}` as TKey)}
                    </span>
                  </div>
                )}
              </label>

              {!isSignup && onForgot && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onForgot}
                    className="text-[11px] font-semibold text-slate-500 transition-colors hover:text-lime-700"
                  >
                    {t('auth.forgot.link')}
                  </button>
                </div>
              )}

              {error && (
                <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-full bg-[#26211c] text-[#fbf6ee] font-bold text-sm flex items-center justify-center gap-2 hover:shadow-[0_10px_26px_-14px_rgba(38,33,28,0.7)] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {busy ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> {isSignup ? t('auth.busy.signup') : t('auth.busy.login')}
                  </>
                ) : (
                  <>
                    {isSignup ? t('auth.submit.signup') : t('auth.submit.login')} <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-500">
              {isSignup ? `${t('auth.haveAccount')} ` : `${t('auth.newHere')} `}
              <button
                type="button"
                onClick={() => switchMode(isSignup ? 'login' : 'signup')}
                className="font-semibold text-lime-700 hover:underline"
              >
                {isSignup ? t('auth.tab.login') : t('auth.createFree')}
              </button>
            </p>
          </div>

          <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-500">
            {t('auth.note1')}
            <br />
            {t('auth.note2')}
          </p>
        </div>
      </div>
    </motion.main>
  );
};
