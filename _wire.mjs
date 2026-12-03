import fs from 'node:fs';

/* 1. AuthPage : prop onForgot + lien sous le champ mot de passe */
{
  const f = 'src/components/AuthPage.tsx';
  let s = fs.readFileSync(f, 'utf8');
  const swap = (a, b) => {
    if (!s.includes(a)) throw new Error('AuthPage missing: ' + a.slice(0, 50));
    s = s.replace(a, b);
  };

  swap(
    `  mode: initialMode = 'login',
  onSuccess,
  onBack,
}: {
  mode?: Mode;
  onSuccess: (user: User) => void;
  onBack: () => void;
}) => {`,
    `  mode: initialMode = 'login',
  onSuccess,
  onBack,
  onForgot,
}: {
  mode?: Mode;
  onSuccess: (user: User) => void;
  onBack: () => void;
  onForgot?: () => void;
}) => {`,
  );

  swap(
    `              {error && (
                <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">`,
    `              {!isSignup && onForgot && (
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
                <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">`,
  );

  fs.writeFileSync(f, s);
}

/* 2. App : routes /forgot et /reset */
{
  const f = 'src/App.tsx';
  let s = fs.readFileSync(f, 'utf8');
  const swap = (a, b) => {
    if (!s.includes(a)) throw new Error('App missing: ' + a.slice(0, 60));
    s = s.replace(a, b);
  };

  swap(
    "import { AuthPage } from './components/AuthPage';",
    "import { AuthPage } from './components/AuthPage';\nimport { ForgotPage } from './components/ForgotPage';\nimport { ResetPage } from './components/ResetPage';",
  );

  swap(
    `  | { name: 'auth'; mode: 'login' | 'signup'; next: string | null }`,
    `  | { name: 'auth'; mode: 'login' | 'signup'; next: string | null }
  | { name: 'forgot' }
  | { name: 'reset'; token: string | null }`,
  );

  swap(
    `  if (path === '/signup') return { name: 'auth', mode: 'signup', next };`,
    `  if (path === '/signup') return { name: 'auth', mode: 'signup', next };
  if (path === '/forgot') return { name: 'forgot' };
  if (path === '/reset') return { name: 'reset', token: url.searchParams.get('token') };`,
  );

  swap(
    `        <AuthPage
          mode={route.mode}
          onBack={() => navigate('/')}`,
    `        <AuthPage
          mode={route.mode}
          onForgot={() => navigate('/forgot')}
          onBack={() => navigate('/')}`,
  );

  swap(
    `      {route.name === 'dashboard' && user && (`,
    `      {route.name === 'forgot' && (
        <ForgotPage onBack={() => navigate('/login')} onDone={() => navigate('/login')} />
      )}

      {route.name === 'reset' && (
        <ResetPage
          token={route.token}
          onBack={() => navigate('/login')}
          onSuccess={(u) => {
            setUser(u);
            toast.success(t('auth.signedIn', { name: u.name || u.email }), toastStyle);
            navigate('/app', { replace: true });
          }}
        />
      )}

      {route.name === 'dashboard' && user && (`,
  );

  fs.writeFileSync(f, s);
}

console.log('client wired');
