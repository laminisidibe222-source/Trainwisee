import React from 'react';
import { CreditCard, LayoutDashboard, LogOut, Settings, Sparkles, X } from 'lucide-react';
import { LanguageToggle, useI18n, type TKey } from '../../i18n';
import type { User } from '../../lib/api';
import { C } from './theme';

export type TabAction = 'dashboard' | 'plans' | 'new';

const TABS: { id: TabAction; icon: typeof LayoutDashboard; key: TKey; short: TKey }[] = [
  { id: 'dashboard', icon: LayoutDashboard, key: 'nav.dashboard', short: 'nav.dashShort' },
  { id: 'plans', icon: CreditCard, key: 'nav.myPlans', short: 'nav.plansShort' },
  { id: 'new', icon: Sparkles, key: 'nav.newPlan', short: 'nav.newShort' },
];

/**
 * Barre d'action mobile. Rendue une seule fois par `App` — et non par chaque
 * page — pour que l'onglet ne disparaisse jamais pendant une navigation.
 */
export const MobileTabBar = ({
  user,
  active,
  onNavigate,
  onLogout,
}: {
  user: User;
  active: TabAction;
  onNavigate: (action: TabAction) => void;
  onLogout: () => void;
}) => {
  const { t } = useI18n();
  const [settingsOpen, setSettingsOpen] = React.useState(false);

  React.useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [settingsOpen]);

  const go = (action: TabAction) => {
    setSettingsOpen(false);
    onNavigate(action);
  };

  const initials = (user.name || user.email).slice(0, 2).toUpperCase();
  const displayName = user.name || user.email.split('@')[0];

  const tabStyle = (on: boolean) =>
    on
      ? ({ background: 'transparent', color: '#26211c', boxShadow: 'inset 0 0 0 2px #26211c' } as const)
      : ({ background: 'transparent', color: '#8b8175' } as const);

  return (
    <>
      {/* panneau Réglages */}
      <div
        onClick={() => setSettingsOpen(false)}
        aria-hidden
        className={`fixed inset-0 z-[45] bg-[#26211c]/35 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden ${
          settingsOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('settings.title')}
        aria-hidden={!settingsOpen}
        className={`fixed inset-x-0 bottom-0 z-[46] max-h-[82vh] overflow-y-auto rounded-t-[28px] border-t border-[rgba(38,33,28,0.08)] bg-[#fffdf8] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 transition-transform duration-300 ease-out lg:hidden ${
          settingsOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
        style={{ boxShadow: '0 -24px 60px -34px rgba(64,52,38,0.5)' }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[rgba(38,33,28,0.14)]" />

        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-extrabold tracking-tight" style={{ color: C.ink }}>
            {t('settings.title')}
          </h2>
          <button
            onClick={() => setSettingsOpen(false)}
            aria-label={t('nav.closeMenu')}
            className="grid h-9 w-9 place-items-center rounded-full text-[#8b8175] hover:bg-[rgba(38,33,28,0.05)]"
          >
            <X size={17} />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-[rgba(38,33,28,0.07)] bg-[#f6efe2] p-3.5">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#9c9083]">{t('settings.account')}</p>
          <div className="mt-2 flex items-center gap-2.5">
            <span
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[11.5px] font-extrabold text-[#241503]"
              style={{ background: C.green }}
            >
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-bold" style={{ color: C.ink }}>{displayName}</p>
              <p className="truncate text-[10.5px] text-[#8b8175]">{user.email}</p>
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between rounded-2xl border border-[rgba(38,33,28,0.07)] bg-[#f6efe2] p-3.5">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#9c9083]">{t('settings.language')}</p>
          <LanguageToggle />
        </div>

        <div className="mt-3 flex flex-col gap-2">
          <button
            onClick={() => go('plans')}
            className="w-full rounded-full border border-[rgba(38,33,28,0.12)] bg-[#fffdf8] py-3 text-[13px] font-bold text-[#26211c]"
          >
            {t('nav.myPlans')}
          </button>
          <button
            onClick={() => {
              setSettingsOpen(false);
              onLogout();
            }}
            className="w-full rounded-full bg-[#26211c] py-3 text-[13px] font-bold text-[#fbf6ee]"
          >
            {t('nav.logout')}
          </button>
        </div>
      </div>

      {/* barre d'onglets fixe */}
      <nav
        aria-label={t('nav.menu')}
        className="fixed inset-x-0 bottom-0 z-40 lg:hidden"
        style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto mb-2 flex max-w-[440px] items-center justify-around gap-1 rounded-[26px] border border-[rgba(38,33,28,0.08)] bg-[rgba(255,253,248,0.94)] px-2.5 py-2 shadow-[0_18px_44px_-24px_rgba(64,52,38,0.45)] backdrop-blur-xl">
          {TABS.map(({ id, icon: Icon, key, short }) => {
            const on = active === id;
            return (
              <button
                key={id}
                onClick={() => go(id)}
                aria-current={on ? 'page' : undefined}
                aria-label={t(key)}
                className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-1.5 transition-transform active:scale-[0.94]"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full transition-all" style={tabStyle(on)}>
                  <Icon size={17} strokeWidth={on ? 2.3 : 1.8} />
                </span>
                <span
                  className="w-full truncate text-center text-[9px] font-semibold leading-none tracking-tight"
                  style={{ color: on ? '#26211c' : '#9c9083' }}
                >
                  {t(short)}
                </span>
              </button>
            );
          })}

          <button
            onClick={() => setSettingsOpen(true)}
            aria-current={settingsOpen ? 'page' : undefined}
            aria-label={t('nav.settings')}
            aria-expanded={settingsOpen}
            className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-1.5 transition-transform active:scale-[0.94]"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full transition-all" style={tabStyle(settingsOpen)}>
              <Settings size={17} strokeWidth={settingsOpen ? 2.3 : 1.8} />
            </span>
            <span
              className="w-full truncate text-center text-[9px] font-semibold leading-none tracking-tight"
              style={{ color: settingsOpen ? '#26211c' : '#9c9083' }}
            >
              {t('nav.settings')}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};

export default MobileTabBar;
