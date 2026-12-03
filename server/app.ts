/**
 * TrainWise API — the only process that talks to Neon.
 *
 *   POST /api/auth/signup    email + password → account + session cookie
 *   POST /api/auth/login     email + password → session cookie
 *   POST /api/auth/logout    destroy session
 *   GET  /api/auth/me        current user (null when signed out)
 *   POST /api/blueprint      (auth) validate profile → store profile + plan → return plan
 *   GET  /api/blueprint/:id  (auth) fetch one of your blueprints
 *   GET  /api/blueprints     (auth) list your blueprints
 *   GET  /api/dashboard      (auth) signed-in home: totals, latest plan, recent
 *   GET  /api/overview       public counters
 *   GET  /api/health         liveness + Neon reachability
 *
 * This module only builds the app. `server/index.ts` listens locally; on Vercel
 * `api/[...path].ts` exports it as a serverless function. Imports stay static and
 * extension-less so both tsx and the Vercel bundler resolve them the same way.
 */
import 'dotenv/config';
import express from 'express';
import { eq, and, gt, lt, desc, count } from 'drizzle-orm';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { db, sql as neon } from '../src/db/index.js';
import { users, profiles, blueprints, sessions, checkins, subscriptions } from '../src/db/schema.js';
import { generateBlueprint } from './plan.js';
import { sendMail, ipHash } from './mail.js';
import {
  RESET_TTL_MIN,
  consumeResetToken,
  issueResetToken,
  recentResetRequests,
  resetLimitReason,
  storePassword,
} from './reset.js';
import { applyWebhook, createCheckout, isPlanId } from './pay.js';
import { onboardingSchema } from '../src/types/onboarding.js';
import {
  SESSION_COOKIE,
  hashPassword,
  verifyPassword,
  newToken,
  hashToken,
  sessionExpiry,
  readCookie,
  setSessionCookie,
  clearSessionCookie,
  allowAttempt,
  EMAIL_RE,
  passwordProblem,
  attachUser,
  requireUser,
} from './auth.js';
import type { AuthedRequest } from './auth.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

export const app = express();
app.disable('x-powered-by');
// Behind Vercel (or any single reverse proxy) req.ip is the proxy address, which
// would make the rate limiter one global bucket. Trust exactly one hop there.
if (process.env.VERCEL) app.set('trust proxy', 1);
app.use(
  express.json({
    limit: '64kb',
    // SasPay signs the exact bytes it sent, so keep a copy before parsing.
    verify: (req, _res, buf) => {
      (req as typeof req & { rawBody?: Buffer }).rawBody = Buffer.from(buf);
    },
  }),
);

/* ---------------- session plumbing ---------------- */

/** Resolve a session token hash to its user, or null when invalid/expired. */
async function userForSession(tokenHash: string) {
  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date())))
    .limit(1);

  if (!row) return null;
  return { id: row.id, email: row.email, name: row.name };
}

// Only API calls need a session lookup — a Neon round-trip per static asset
// would be slow and expensive once `dist/` is served from this process.
const withUser = attachUser(userForSession);
app.use((req, res, next) => (req.path.startsWith('/api/') ? withUser(req, res, next) : next()));

async function createSession(userId: number, userAgent: string | undefined) {
  const { token, tokenHash } = newToken();
  await db.insert(sessions).values({
    id: hashToken(token).slice(0, 32),
    userId,
    tokenHash,
    userAgent: userAgent?.slice(0, 250) ?? null,
    expiresAt: sessionExpiry(),
  });
  // cheap housekeeping: drop expired sessions while we are here
  db.delete(sessions)
    .where(lt(sessions.expiresAt, new Date()))
    .catch((err) => console.error('[sessions] cleanup failed', err));
  return token;
}

const publicUser = (u: { id: number; email: string; name: string | null }) => ({
  id: u.id,
  email: u.email,
  name: u.name,
});

/* ---------------- auth routes ---------------- */

app.post('/api/auth/signup', async (req, res) => {
  if (!allowAttempt(`signup:${req.ip}`)) {
    return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  }

  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = req.body?.password;
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : null;

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  const pwProblem = passwordProblem(password);
  if (pwProblem) return res.status(400).json({ error: pwProblem });

  try {
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) return res.status(409).json({ error: 'That email already has an account. Sign in instead.' });

    const [created] = await db
      .insert(users)
      .values({ email, name, passwordHash: await hashPassword(password) })
      .returning({ id: users.id, email: users.email, name: users.name });

    const token = await createSession(created.id, req.headers['user-agent']);
    setSessionCookie(res, token);
    res.status(201).json({ ok: true, user: publicUser(created) });
  } catch (err) {
    console.error('[signup]', err);
    res.status(503).json({ error: 'Could not create the account — is Neon reachable?' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = req.body?.password;

  if (!allowAttempt(`login:${req.ip}:${email}`, 10, 15 * 60_000)) {
    return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  }
  if (!EMAIL_RE.test(email) || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const ok = user ? await verifyPassword(password, user.passwordHash) : false;

    if (!user || !ok) {
      // Same message either way — never reveal whether an email exists.
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }

    const token = await createSession(user.id, req.headers['user-agent']);
    setSessionCookie(res, token);
    res.json({ ok: true, user: publicUser(user) });
  } catch (err) {
    console.error('[login]', err);
    res.status(503).json({ error: 'Could not sign in — is Neon reachable?' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  const token = readCookie(req, SESSION_COOKIE);
  if (token) {
    try {
      await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
    } catch (err) {
      console.error('[logout]', err);
    }
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = (req as AuthedRequest).user;
  res.json({ ok: true, user: user ? publicUser(user) : null });
});

app.post('/api/auth/forgot', async (req, res) => {
  // Always the same answer, whether the address exists or not — otherwise this
  // screen becomes a customer directory.
  const generic = { ok: true, message: 'Si un compte existe pour cette adresse, le lien vient de partir.' };
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });

  try {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) return res.status(200).json(generic);

    const ip = ipHash(req);
    const why = resetLimitReason(await recentResetRequests(user.id, ip));
    if (why) {
      console.info(`[reset] demande limitée (${why}) pour user=${user.id}`);
      return res.status(200).json(generic);
    }

    const token = await issueResetToken(user.id, ip);
    const base = (process.env.APP_URL ?? `https://${req.headers.host ?? 'trainwisee.vercel.app'}`).replace(/\/+$/, '');
    const link = `${base}/reset?token=${encodeURIComponent(token)}`;

    const text = [
      'Bonjour,',
      '',
      'Quelqu\'un a demandé à réinitialiser le mot de passe de votre compte TrainWise.',
      `Ouvrez ce lien dans les ${RESET_TTL_MIN} minutes :`,
      link,
      '',
      'Le lien ne sert qu\'une fois. Si vous n\'êtes pas à l\'origine de la demande, ignorez cet e-mail :',
      'votre mot de passe actuel reste valable.',
      '',
      '— TrainWise',
    ].join('\n');

    const html = `<!doctype html><html lang="fr"><body style="margin:0;padding:28px 16px;background:#F7F8F3;font-family:Inter,Arial,sans-serif;color:#0F172A">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid rgba(15,23,42,.10);border-radius:18px;overflow:hidden">
    <tr><td style="padding:22px 26px 0">
      <p style="margin:0;font:600 11px/1 ui-monospace,monospace;letter-spacing:.18em;text-transform:uppercase;color:#65A30D">TrainWise</p>
      <h1 style="margin:10px 0 0;font:700 23px/1.2 Georgia,serif">Réinitialiser votre mot de passe</h1>
    </td></tr>
    <tr><td style="padding:14px 26px 0;font-size:14px;line-height:1.6;color:rgba(15,23,42,.72)">
      <p style="margin:0 0 12px">Quelqu'un a demandé un nouveau mot de passe pour ce compte. Le lien ne sert qu'une fois et expire dans <strong>${RESET_TTL_MIN} minutes</strong>.</p>
      <p style="margin:18px 0">
        <a href="${link}" style="display:inline-block;background:#BEF264;color:#1A2E05;text-decoration:none;font-weight:700;font-size:14px;padding:13px 20px;border-radius:12px">Choisir un nouveau mot de passe</a>
      </p>
      <p style="margin:0 0 6px;font-size:12px;color:rgba(15,23,42,.5)">Si le bouton ne s'ouvre pas, copiez ce lien :</p>
      <p style="margin:0;font-size:12px;word-break:break-all;color:#4D7C0F">${link}</p>
      <p style="margin:18px 0 0;font-size:12.5px;color:rgba(15,23,42,.55)">Vous n'avez rien demandé ? Ignorez cet e-mail : votre mot de passe actuel reste valable.</p>
    </td></tr>
    <tr><td style="padding:20px 26px 24px;font-size:11px;color:rgba(15,23,42,.4)">TrainWise · aucune donnée de votre profil n'est incluse dans ce message.</td></tr>
  </table>
</body></html>`;

    try {
      await sendMail({ to: email, subject: 'Réinitialiser votre mot de passe TrainWise', text, html });
    } catch (err) {
      console.error(`[reset] envoi impossible pour user=${user.id} :`, String(err).slice(0, 200));
    }
    return res.status(200).json(generic);
  } catch (err) {
    console.error('[forgot]', err);
    return res.status(503).json({ error: 'Could not send the link — is Neon reachable?' });
  }
});

app.post('/api/auth/reset', async (req, res) => {
  const token = String(req.body?.token ?? '').trim();
  const password = req.body?.password;
  if (!token) return res.status(400).json({ error: 'Lien incomplet. Rouvrez le lien reçu par e-mail.' });
  const pwProblem = passwordProblem(password);
  if (pwProblem) return res.status(400).json({ error: pwProblem });

  try {
    const userId = await consumeResetToken(token);
    if (!userId) return res.status(400).json({ error: 'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.' });

    await storePassword(userId, await hashPassword(password));
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) return res.status(400).json({ error: 'Account not found.' });

    // storePassword already killed every session; open a fresh one so the user
    // lands signed in instead of being bounced to the login screen.
    const sessionToken = await createSession(user.id, req.headers['user-agent']);
    setSessionCookie(res, sessionToken);

    try {
      await sendMail({
        to: user.email,
        subject: 'Votre mot de passe TrainWise vient d\'être modifié',
        text:
          'Votre mot de passe TrainWise vient d\'être modifié. Toutes les autres sessions ont été fermées.\n\n' +
          'Si ce n\'est pas vous, répondez à cet e-mail immédiatement.',
      });
    } catch {
      /* l'alerte ne doit jamais bloquer la réinitialisation */
    }

    res.json({ ok: true, user: publicUser(user) });
  } catch (err) {
    console.error('[reset]', err);
    res.status(503).json({ error: 'Could not reset the password — is Neon reachable?' });
  }
});

/* ---------------- blueprint routes ---------------- */

app.post('/api/blueprint', async (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;

  const parsed = onboardingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid profile',
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }

  const p = parsed.data;

  try {
    const plan = generateBlueprint(p);

    const profileValues = {
      age: p.age,
      sex: p.sex,
      heightCm: p.heightCm,
      weightKg: p.weightKg,
      bodyfatPct: p.bodyfatPct ?? null,
      goal: p.goal,
      activityLevel: p.activityLevel,
      experience: p.experience,
      equipment: p.equipment,
      injuries: p.injuries ?? [],
      sleepHours: p.sleepHours,
      dietPreference: p.dietPreference,
      allergies: p.allergies ?? [],
      budget: p.budget,
      updatedAt: new Date(),
    };

    // One profile per user. The unique key on user_id makes this a single atomic
    // statement, so two requests at once can no longer create two rows.
    await db
      .insert(profiles)
      .values({ userId: user.id, ...profileValues })
      .onConflictDoUpdate({ target: profiles.userId, set: profileValues });

    const [saved] = await db
      .insert(blueprints)
      .values({
        userId: user.id,
        profileSnapshot: p,
        trainingPlan: plan.trainingPlan,
        nutritionPlan: plan.nutritionPlan,
        recoveryPlan: plan.recoveryPlan,
        roadmap: plan.roadmap,
        modelVersion: plan.modelVersion,
      })
      .returning({ id: blueprints.id, createdAt: blueprints.createdAt });

    res.status(201).json({ ok: true, id: saved.id, createdAt: saved.createdAt, blueprint: plan });
  } catch (err) {
    console.error('[blueprint]', err);
    res.status(503).json({ ok: false, error: 'could not save the blueprint — is Neon reachable?' });
  }
});

app.get('/api/blueprints', async (req, res) => {  const user = requireUser(req, res);
  if (!user) return;

  try {
    const rows = await db
      .select({
        id: blueprints.id,
        createdAt: blueprints.createdAt,
        modelVersion: blueprints.modelVersion,
        goal: blueprints.profileSnapshot,
      })
      .from(blueprints)
      .where(eq(blueprints.userId, user.id))
      .orderBy(desc(blueprints.createdAt))
      .limit(20);

    res.json({
      ok: true,
      blueprints: rows.map((r) => ({
        id: r.id,
        createdAt: r.createdAt,
        modelVersion: r.modelVersion,
        goal: (r.goal as { goal?: string } | null)?.goal ?? null,
      })),
    });
  } catch (err) {
    console.error('[blueprints]', err);
    res.status(503).json({ ok: false, error: 'database unavailable' });
  }
});

/**
 * Everything the dashboard needs, in one round trip. The signed-in home used to
 * fire three separate requests (user, list, plan), which on a cold serverless
 * instance means three cold starts.
 */
app.get('/api/dashboard', async (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;

  try {
    const [recent, planTotals, checkinTotals, lastCheckin, subRows] = await Promise.all([
      db
        .select()
        .from(blueprints)
        .where(eq(blueprints.userId, user.id))
        .orderBy(desc(blueprints.createdAt))
        .limit(4),
      db.select({ n: count() }).from(blueprints).where(eq(blueprints.userId, user.id)),
      db.select({ n: count() }).from(checkins).where(eq(checkins.userId, user.id)),
      db
        .select({ date: checkins.date, weightKg: checkins.weightKg, energy: checkins.energy })
        .from(checkins)
        .where(eq(checkins.userId, user.id))
        .orderBy(desc(checkins.date))
        .limit(1),
      db
        .select({
          plan: subscriptions.plan,
          status: subscriptions.status,
          currentPeriodEnd: subscriptions.currentPeriodEnd,
        })
        .from(subscriptions)
        .where(eq(subscriptions.userId, user.id))
        .orderBy(desc(subscriptions.id))
        .limit(1),
    ]);

    const [latestRow] = recent;

    res.json({
      ok: true,
      user: publicUser(user),
      totals: { plans: planTotals[0]?.n ?? 0, checkins: checkinTotals[0]?.n ?? 0 },
      checkin: lastCheckin[0] ?? null,
      subscription: subRows[0] ?? null,
      // The newest plan ships in full so "open my plan" does not need a second
      // request; the rest are summaries because the list is only navigation.
      latest: latestRow
        ? {
            id: latestRow.id,
            createdAt: latestRow.createdAt,
            modelVersion: latestRow.modelVersion,
            profile: latestRow.profileSnapshot,
            plan: {
              trainingPlan: latestRow.trainingPlan,
              nutritionPlan: latestRow.nutritionPlan,
              recoveryPlan: latestRow.recoveryPlan,
              roadmap: latestRow.roadmap,
              modelVersion: latestRow.modelVersion,
            },
          }
        : null,
      recent: recent.slice(1).map((r) => ({
        id: r.id,
        createdAt: r.createdAt,
        modelVersion: r.modelVersion,
        goal: (r.profileSnapshot as { goal?: string } | null)?.goal ?? null,
      })),
    });
  } catch (err) {
    console.error('[dashboard]', err);
    res.status(503).json({ ok: false, error: 'database unavailable' });
  }
});

app.get('/api/blueprint/:id', async (req, res) => {  const user = requireUser(req, res);
  if (!user) return;

  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'bad id' });

  try {
    const [row] = await db
      .select()
      .from(blueprints)
      .where(and(eq(blueprints.id, id), eq(blueprints.userId, user.id)))
      .limit(1);

    // 404 rather than 403: do not confirm other people's blueprint ids.
    if (!row) return res.status(404).json({ error: 'not found' });
    res.json({ ok: true, blueprint: row });
  } catch (err) {
    console.error('[blueprint:get]', err);
    res.status(503).json({ ok: false, error: 'database unavailable' });
  }
});

/* ---------------- payments ---------------- */

/** Starts a hosted SasPay checkout for a paid plan. Auth required. */
app.post('/api/pay/checkout', async (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;

  const planId = (req.body as { plan?: unknown } | undefined)?.plan;
  if (!isPlanId(planId)) {
    return res.status(400).json({ error: 'Unknown plan.' });
  }

  const result = await createCheckout({ id: user.id, email: user.email, name: user.name ?? null }, planId);
  if (!result.ok) return res.status(result.status).json({ error: result.error });
  return res.json({ ok: true, url: result.url });
});

/** SasPay IPN. Signature-verified, so no session is required here. */
app.post('/api/pay/webhook', async (req, res) => {
  const raw =
    (req as typeof req & { rawBody?: Buffer }).rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), 'utf8');
  const result = await applyWebhook(raw, {
    signature: req.header('x-webhook-signature') ?? undefined,
    timestamp: req.header('x-webhook-timestamp') ?? undefined,
  });
  return res.status(result.status).json(result.body);
});

/* ---------------- subscription ---------------- */

/** The signed-in account's current forfait, or null on the free tier. */
app.get('/api/subscription', async (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;

  try {
    const [row] = await db
      .select({
        plan: subscriptions.plan,
        status: subscriptions.status,
        currentPeriodEnd: subscriptions.currentPeriodEnd,
      })
      .from(subscriptions)
      .where(eq(subscriptions.userId, user.id))
      .orderBy(desc(subscriptions.id))
      .limit(1);

    return res.json({ ok: true, subscription: row ?? null });
  } catch (err) {
    console.error('[subscription] read failed:', err);
    return res.status(503).json({ error: 'Could not read the subscription.' });
  }
});

/* ---------------- public routes ---------------- */

app.get('/api/health', async (_req, res) => {
  const started = performance.now();
  try {
    await neon`select 1`;
    // dbMs separates "the database is far away" from "this instance just cold
    // started" when someone is staring at a slow page.
    res.json({
      ok: true,
      db: 'up',
      dbMs: Math.round(performance.now() - started),
      region: process.env.VERCEL_REGION ?? 'local',
      ts: new Date().toISOString(),
    });
  } catch (err) {
    // Log the detail, never ship it: it contains the Neon host.
    console.error('[health]', err);
    res.status(503).json({ ok: false, db: 'down' });
  }
});

app.get('/api/overview', async (_req, res) => {
  try {
    const [[accountCount], [blueprintCount]] = await Promise.all([
      db.select({ n: count() }).from(users),
      db.select({ n: count() }).from(blueprints),
    ]);

    const goals = await neon`
      select goal, count(*)::int as n
      from profiles
      where goal is not null
      group by goal
      order by n desc
    `;

    res.json({
      ok: true,
      totals: {
        accounts: Number(accountCount.n),
        blueprints: Number(blueprintCount.n),
      },
      goalMix: goals.map((r) => ({ goal: String(r.goal), n: Number(r.n) })),
      ts: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[overview]', err);
    res.status(503).json({ ok: false, error: 'database unavailable' });
  }
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'not found' }));

/* Serve the built SPA locally (`npm start`); on Vercel the CDN handles `dist/`. */
const dist = join(root, 'dist');
if (!process.env.VERCEL && existsSync(dist)) app.use(express.static(dist));

/* Malformed JSON and other thrown errors answer in JSON, never an HTML page. */
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (res.headersSent) return;
  const status = (err as { status?: number; statusCode?: number })?.status ?? (err as { statusCode?: number })?.statusCode;
  if (status === 400) return res.status(400).json({ ok: false, error: 'Invalid JSON body.' });
  console.error('[unhandled]', err);
  res.status(500).json({ ok: false, error: 'Unexpected server error.' });
});

export default app;
