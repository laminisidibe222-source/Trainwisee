import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { forgotPassword, ApiError } from '../lib/api';
import { Logo } from './Logo';
import { LanguageToggle, useI18n } from '../i18n';

/**
 * « Mot de passe oublié ». The answer never says whether the address exists —
 * the screen would otherwise become a customer directory.
 */
export const ForgotPage = ({ onBack, onDone }: { onBack: () => void; onDone: () => void }) => {
  const { t, tError } = useI18n();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) return setError(t('auth.err.email'));

    setBusy(true);
    try {
      await forgotPassword(trimmed);
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? tError(err.message as never) : t('auth.err.generic'));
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

            <h1 className="mt-6 text-2xl font-bold tracking-tight">
              {sent ? t('auth.forgot.sentTitle') : t('auth.forgot.title')}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {sent ? t('auth.forgot.sentBody') : t('auth.forgot.sub')}
            </p>

            {error && (
              <p role="alert" className="mt-5 flex gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                <AlertCircle size={15} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}

            {sent ? (
              <div className="mt-6 space-y-3">
                <div className="flex gap-2.5 rounded-xl border border-lime-600/25 bg-lime-600/[0.08] p-3 text-[12.5px] leading-relaxed text-slate-700">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-lime-700" />
                  <p>
                    {t('auth.forgot.check')} <span className="font-semibold text-slate-900">{email.trim().toLowerCase()}</span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setSent(false); setError(null); }}
                  className="w-full rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-900 transition-colors hover:border-lime-600/60"
                >
                  {t('auth.forgot.again')}
                </button>
                <button
                  type="button"
                  onClick={onDone}
                  className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  {t('auth.forgot.backLogin')}
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{t('auth.email')}</span>
                  <div className="mt-2 relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-3 text-slate-900 placeholder:text-slate-400 focus:border-lime-600 focus:ring-2 focus:ring-lime-600/15 outline-none transition-all"
                    />
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                >
                  {busy ? (
                    <><Loader2 size={17} className="animate-spin" /> {t('auth.forgot.busy')}</>
                  ) : (
                    <>{t('auth.forgot.submit')} <ArrowRight size={16} /></>
                  )}
                </button>
              </form>
            )}

            <p className="mt-6 text-center">
              <button onClick={onDone} className="text-[11.5px] font-semibold text-slate-500 hover:text-slate-900">
                ← {t('auth.forgot.backLogin')}
              </button>
            </p>
          </div>
        </div>
      </div>
    </motion.main>
  );
};
