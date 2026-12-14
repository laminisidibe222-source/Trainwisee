import React from 'react';
import { Bell, CreditCard, HelpCircle, LayoutDashboard, LogOut, Settings, Sparkles } from 'lucide-react';
import { LogoMark } from '../Logo';
import { LanguageToggle, useI18n, type TKey } from '../../i18n';
import type { User } from '../../lib/api';
import { C } from './theme';

type Action = 'dashboard' | 'plans' | 'new';

const LINKS: { id: Action; icon: typeof LayoutDashboard; key: TKey }[] = [
  { id: 'dashboard', icon: LayoutDashboard, key: 'nav.dashboard' },
  { id: 'plans', icon: CreditCard, key: 'nav.myPlans' },
  { id: 'new', icon: Sparkles, key: 'nav.newPlan' },
];

/**
 * Account frame: the navigation is a single top bar inside one large white
 * rounded frame on a warm canvas — no sidebar and no hamburger. On mobile the
 * links live in the fixed bottom bar (`MobileTabBar`), which `App` renders once
 * so it never unmounts between routes.
 */
export const Shell = ({
  user,
  active,
  onNavigate,
  onLogout,
  search,
  title,
  children,
}: {
  user: User;
  active: Action;
  onNavigate: (action: Action) => void;
  onLogout: () => void;
  search?: React.ReactNode;
  title?: React.ReactNode;
  children: React.ReactNode;
}) => {
  const { t } = useI18n();

  const go = (action: Action) => {
    onNavigate(action);
  };

  const initials = (user.name || user.email).slice(0, 2).toUpperCase();
  const displayName = user.name || user.email.split('@')[0];

  const navLink = (id: Action, key: TKey) => {
    const on = active === id;
    return (
      <button
        key={id}
        onClick={() => go(id)}
        aria-current={on ? 'page' : undefined}
        className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors ${
          on ? 'text-[#241503]' : 'text-[#6b6155] hover:bg-[rgba(38,33,28,0.05)] hover:text-[#26211c]'
        }`}
        style={on ? { background: C.green } : undefined}
      >
        {t(key)}
      </button>
    );
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg,#E9F5EC 0%,#EEF1F7 52%,#F7EFF3 100%)' }}>
      {/* frame */}
      <div className="mx-auto w-full max-w-[1440px] p-0 sm:p-4 lg:p-6">
        <div className="overflow-hidden rounded-none bg-white shadow-[0_40px_90px_-70px_rgba(16,32,26,0.7)] ring-1 ring-black/[0.04] sm:rounded-[26px]">
          {/* top navigation */}
          <header className="flex items-center gap-3 border-b border-black/[0.06] px-4 py-3 sm:px-6 lg:py-4">
            <button onClick={() => go('dashboard')} className="flex shrink-0 items-center gap-2.5" aria-label="TrainWise">
              <LogoMark size={30} />
              <span className="font-display text-[16px] font-extrabold tracking-tight" style={{ color: C.ink }}>
                TrainWise
              </span>
            </button>

            <nav className="ml-2 hidden items-center gap-0.5 lg:flex" aria-label={t('nav.menu')}>
              {LINKS.map(({ id, key }) => navLink(id, key))}
            </nav>

            <div className="ml-auto flex items-center gap-2">
              {search && <div className="hidden md:block md:w-[220px]">{search}</div>}
              <LanguageToggle className="hidden sm:inline-flex" />
              <button aria-label="Notifications" className="hidden h-9 w-9 place-items-center rounded-full text-[#8A9299] hover:bg-black/[0.04] sm:grid">
                <Bell size={16} />
              </button>
              <button aria-label="Réglages" className="hidden h-9 w-9 place-items-center rounded-full text-[#8A9299] hover:bg-black/[0.04] sm:grid">
                <Settings size={16} />
              </button>
              <div className="hidden items-center gap-2 border-l border-black/[0.08] pl-3 lg:flex">
                <span className="text-[12px] font-semibold" style={{ color: C.ink }}>{displayName}</span>
                <span className="grid h-8 w-8 place-items-center rounded-full text-[10.5px] font-extrabold text-[#241503]" style={{ background: C.green }}>
                  {initials}
                </span>
              </div>
              <button onClick={onLogout} aria-label={t('nav.logout')} className="hidden h-9 w-9 place-items-center rounded-full text-[#8A9299] hover:bg-red-50 hover:text-red-600 sm:grid">
                <LogOut size={16} />
              </button>
            </div>
          </header>

          {title && (
            <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-6">
              <div className="text-[12.5px] font-semibold" style={{ color: C.ink }}>{title}</div>
              <HelpCircle size={14} className="text-[#B6C0BB]" />
            </div>
          )}

          <div className="px-4 pb-36 pt-4 sm:px-6 sm:pb-8 sm:pt-5 lg:pb-8">{children}</div>
        </div>
      </div>
    </div>
  );
};

export default Shell;
