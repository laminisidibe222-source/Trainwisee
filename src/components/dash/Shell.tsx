import React from 'react';
import { Bell, CreditCard, HelpCircle, LayoutDashboard, LogOut, Menu, Plus, Settings, Sparkles, X } from 'lucide-react';
import { Logo, LogoMark } from '../Logo';
import { LanguageToggle, useI18n, type TKey } from '../../i18n';
import type { User } from '../../lib/api';
import { C } from './theme';

type Action = 'dashboard' | 'plans' | 'new';

const LINKS: { id: Action; icon: typeof LayoutDashboard; key: TKey }[] = [
  { id: 'dashboard', icon: LayoutDashboard, key: 'nav.dashboard' },
  { id: 'plans', icon: CreditCard, key: 'nav.myPlans' },
  { id: 'new', icon: Sparkles, key: 'nav.newPlan' },
];

type Summary = { split: string; goal: string; kcal: number; week: number } | null;

/**
 * Account frame rebuilt from the banking-dashboard reference: the navigation is
 * a single top bar inside one large white rounded frame on a cool canvas — no
 * sidebar. Below `lg` the same links live in a left drawer behind a hamburger.
 */
export const Shell = ({
  user,
  active,
  onNavigate,
  onLogout,
  search,
  title,
  planSummary,
  children,
}: {
  user: User;
  active: Action;
  onNavigate: (action: Action) => void;
  onLogout: () => void;
  search?: React.ReactNode;
  title?: React.ReactNode;
  planSummary?: Summary;
  children: React.ReactNode;
}) => {
  const { t } = useI18n();
  const [open, setOpen] = React.useState(false);
  const drawerRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (drawerRef.current) drawerRef.current.inert = !open;
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const go = (action: Action) => {
    setOpen(false);
    onNavigate(action);
  };

  const initials = (user.name || user.email).slice(0, 2).toUpperCase();
  const displayName = user.name || user.email.split('@')[0];

  const navLink = (id: Action, key: TKey, onClick?: () => void) => {
    const on = active === id;
    return (
      <button
        key={id}
        onClick={() => {
          onClick?.();
          go(id);
        }}
        aria-current={on ? 'page' : undefined}
        className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors ${
          on ? 'text-[#241503]' : 'text-[#C9BEDF] hover:bg-white/[0.06] hover:text-white'
        }`}
        style={on ? { background: C.green } : undefined}
      >
        {t(key)}
      </button>
    );
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg,#E9F5EC 0%,#EEF1F7 52%,#F7EFF3 100%)' }}>
      {/* mobile bar */}
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-black/5 bg-white px-3 py-2.5 lg:hidden">
        <button
          onClick={() => setOpen(true)}
          aria-label={t('nav.openMenu')}
          aria-expanded={open}
          aria-controls="tw-drawer"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[#241503]"
          style={{ background: C.green }}
        >
          <Menu size={18} />
        </button>
        <button onClick={() => go('dashboard')} aria-label="TrainWise" className="shrink-0">
          <Logo size={24} />
        </button>
        <div className="ml-auto flex items-center gap-2">
          <LanguageToggle />
          <button
            onClick={() => go('new')}
            className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-[11px] font-bold text-[#241503]"
            style={{ background: C.green }}
          >
            <Plus size={13} /> {t('nav.newShort')}
          </button>
        </div>
      </header>

      {/* drawer */}
      <div
        onClick={() => setOpen(false)}
        aria-hidden
        className={`fixed inset-0 z-40 bg-[#0B1F18]/50 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <aside
        ref={drawerRef}
        id="tw-drawer"
        aria-label={t('nav.menu')}
        aria-hidden={!open}
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col bg-white px-4 pb-5 pt-5 shadow-2xl transition-transform duration-300 ease-out lg:hidden ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between">
          <Logo size={26} />
          <button
            onClick={() => setOpen(false)}
            aria-label={t('nav.closeMenu')}
            className="grid h-9 w-9 place-items-center rounded-lg text-[#5E6B66] hover:bg-black/[0.05]"
          >
            <X size={17} />
          </button>
        </div>

        <nav className="mt-6 flex flex-col gap-1" aria-label={t('nav.menu')}>
          {LINKS.map(({ id, icon: Icon, key }) => {
            const on = active === id;
            return (
              <button
                key={id}
                onClick={() => go(id)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition-colors ${
                  on ? 'text-[#241503]' : 'text-[#C9BEDF] hover:bg-white/[0.06]'
                }`}
                style={on ? { background: C.green } : undefined}
              >
                <Icon size={17} className={on ? 'text-[#241503]' : 'text-[#94A29C]'} />
                {t(key)}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl p-4 text-white" style={{ background: C.panel }}>
          <p className="text-[13px] font-bold">{planSummary?.split ?? t('nav.newPlan')}</p>
          <p className="mt-0.5 text-[11px] text-white/60">
            {planSummary ? `${planSummary.kcal} kcal · ${t('dash.weekOf', { n: planSummary.week })}` : t('nav.newShort')}
          </p>
        </div>

        <div className="mt-3 flex items-center gap-2.5 border-t border-black/[0.06] pt-4">
          <span className="grid h-9 w-9 place-items-center rounded-full text-[11px] font-extrabold text-[#241503]" style={{ background: C.green }}>
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-bold" style={{ color: C.ink }}>{displayName}</p>
            <p className="truncate text-[10px] text-[#8A9299]">{user.email}</p>
          </div>
          <button onClick={onLogout} aria-label={t('nav.logout')} className="grid h-8 w-8 place-items-center rounded-lg text-[#8A9299] hover:bg-red-50 hover:text-red-600">
            <LogOut size={15} />
          </button>
        </div>
      </aside>

      {/* frame */}
      <div className="mx-auto w-full max-w-[1440px] p-0 sm:p-4 lg:p-6">
        <div className="overflow-hidden rounded-none bg-white shadow-[0_40px_90px_-70px_rgba(16,32,26,0.7)] ring-1 ring-black/[0.04] sm:rounded-[26px]">
          {/* top navigation */}
          <header className="flex items-center gap-3 border-b border-black/[0.06] px-4 py-3 sm:px-6 lg:py-4">
            <button onClick={() => go('dashboard')} className="flex shrink-0 items-center gap-2.5" aria-label="TrainWise">
              <LogoMark size={30} />
              <span className="hidden font-display text-[16px] font-extrabold tracking-tight sm:inline" style={{ color: C.ink }}>
                TrainWise
              </span>
            </button>

            <nav className="ml-2 hidden items-center gap-0.5 lg:flex" aria-label={t('nav.menu')}>
              {LINKS.map(({ id, key }) => navLink(id, key))}
            </nav>

            <div className="ml-auto flex items-center gap-2">
              {search && <div className="hidden md:block md:w-[220px]">{search}</div>}
              <LanguageToggle className="hidden sm:inline-flex" />
              <button aria-label="Notifications" className="grid h-11 w-11 place-items-center rounded-full text-[#8A9299] hover:bg-black/[0.04] sm:h-9 sm:w-9">
                <Bell size={16} />
              </button>
              <button aria-label="Réglages" className="hidden h-11 w-11 place-items-center rounded-full text-[#8A9299] hover:bg-black/[0.04] sm:grid sm:h-9 sm:w-9">
                <Settings size={16} />
              </button>
              <div className="hidden items-center gap-2 border-l border-black/[0.08] pl-3 sm:flex">
                <span className="text-[12px] font-semibold" style={{ color: C.ink }}>{displayName}</span>
                <span className="grid h-8 w-8 place-items-center rounded-full text-[10.5px] font-extrabold text-[#241503]" style={{ background: C.green }}>
                  {initials}
                </span>
              </div>
              <button onClick={onLogout} aria-label={t('nav.logout')} className="grid h-11 w-11 place-items-center rounded-full text-[#8A9299] hover:bg-red-50 hover:text-red-600 sm:h-9 sm:w-9">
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

          <div className="px-4 pb-8 pt-4 sm:px-6 sm:pb-8 sm:pt-5">{children}</div>
        </div>
      </div>
    </div>
  );
};
