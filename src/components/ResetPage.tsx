import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Loader2, Lock } from 'lucide-react';
import { resetPassword, ApiError, type User } from '../lib/api';
import { Logo } from './Logo';
import { LanguageToggle, useI18n } from '../i18n';

/**
 * Opened from the e-mail. The token only lives in the URL: it is sent once, the
 * server consumes it, then the new session cookie is already set.
 */
export const ResetPage = ({
  token,
  onBack,
  onSuccess,
}: {
  token: string | null;
  onBack: () => void;
  onSuccess: (user: User) => void;
}) => {
  const { t, tError } = useI18n();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token) return setError(t('auth.reset.missing'));
    if (password.length < 8) return setError(t('auth.err.short'));
    if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) return setError(t('auth.err.mix'));
    if (password !== confirm) return setError(t('auth.reset.err.match'));

    setBusy(true);
    try {
      const res = await resetPassword(token, password);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof ApiError ? tError(err.message) : t('auth.err.generic'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen bg-white text-slate-900 flex flex-col overflow-x-clip">
      <div className="relative flex-1 flex items-center justify-center px-6 py-10">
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

            <h1 className="mt-6 text-2xl font-bold tracking-tight">{t('auth.reset.title')}</h1>
            <p className="mt-2 text-sm text-slate-600">{t('auth.reset.sub')}</p>

            <div className="mt-5 flex gap-2 rounded-xl border border-lime-600/25 bg-lime-600/[0.07] p-3 text-[12px] leading-relaxed text-slate-700">
              <KeyRound size={15} className="mt-0.5 shrink-0 text-lime-700" />
              <p>{t('auth.reset.note')}</p>
            </div>

            {!token && (
              <p role="alert" className="mt-3 flex gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                <AlertCircle size={15} className="mt-0.5 shrink-0" /> {t('auth.reset.missing')}
              </p>
            )}

            {error && (
              <p role="alert" className="mt-3 flex gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                <AlertCircle size={15} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{t('auth.password')}</span>
                <div className="mt-2 relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('auth.passwordHint')}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-11 py-3 text-slate-900 placeholder:text-slate-400 focus:border-lime-600 focus:ring-2 focus:ring-lime-600/15 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? t('auth.hide') : t('auth.show')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                  >
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{t('auth.reset.confirm')}</span>
                <div className="mt-2 relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-3 text-slate-900 placeholder:text-slate-400 focus:border-lime-600 focus:ring-2 focus:ring-lime-600/15 outline-none transition-all"
                  />
                </div>
              </label>

              <button
                type="submit"
                disabled={busy || !token}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
              >
                {busy ? (
                  <><Loader2 size={17} className="animate-spin" /> {t('auth.reset.busy')}</>
                ) : (
                  <>{t('auth.reset.submit')} <ArrowRight size={16} /></>
                )}
              </button>
            </form>

            <p className="mt-6 text-center">
              <button onClick={onBack} className="text-[11.5px] font-semibold text-slate-500 hover:text-slate-900">
                ← {t('auth.forgot.backLogin')}
              </button>
            </p>
          </div>
        </div>
      </div>
    </motion.main>
  );
};
