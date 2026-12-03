/**
 * Password reset, shared shape with SenAgro/SmaAlbum: a single-use token, kept
 * as a SHA-256 in the database, 45 minutes, plus DB-backed limits. TrainWise
 * sessions live in Postgres (opaque tokens), so a reset kills them outright —
 * no JWT claim to carry around.
 */
import crypto from 'node:crypto';
import { and, count, eq, gt, isNull } from 'drizzle-orm';
import { db } from '../src/db/index.js';
import { passwordResets, sessions, users } from '../src/db/schema.js';

export const RESET_TTL_MIN = 45;
const MAX_PER_USER_DAY = 5;
const MAX_PER_IP_HOUR = 8;
const COOLDOWN_SEC = 60;

export const hashResetToken = (token: string) =>
  crypto.createHash('sha256').update(String(token)).digest('hex');

export const newResetToken = () => crypto.randomBytes(32).toString('base64url');

const since = (ms: number) => new Date(Date.now() - ms);

export async function recentResetRequests(userId: number, ip: string) {
  const [day] = await db
    .select({ n: count() })
    .from(passwordResets)
    .where(and(eq(passwordResets.userId, userId), gt(passwordResets.createdAt, since(86_400_000))));
  const [minute] = await db
    .select({ n: count() })
    .from(passwordResets)
    .where(and(eq(passwordResets.userId, userId), gt(passwordResets.createdAt, since(COOLDOWN_SEC * 1000))));
  const [hour] = await db
    .select({ n: count() })
    .from(passwordResets)
    .where(and(eq(passwordResets.ipHash, ip), gt(passwordResets.createdAt, since(3_600_000))));
  return { userDay: day?.n ?? 0, userMinute: minute?.n ?? 0, ipHour: hour?.n ?? 0 };
}

export function resetLimitReason({ userDay, userMinute, ipHour }: Awaited<ReturnType<typeof recentResetRequests>>) {
  if (userMinute > 0) return 'cooldown';
  if (userDay >= MAX_PER_USER_DAY) return 'user_day';
  if (ipHour >= MAX_PER_IP_HOUR) return 'ip_hour';
  return null;
}

/** Creates a token and returns its clear value — only ever sent by e-mail. */
export async function issueResetToken(userId: number, ip: string) {
  const token = newResetToken();
  await db.insert(passwordResets).values({
    id: crypto.randomUUID(),
    userId,
    tokenHash: hashResetToken(token),
    ipHash: ip,
    expiresAt: new Date(Date.now() + RESET_TTL_MIN * 60_000),
  });
  return token;
}

/** Consumes a valid token; returns the user id or null. */
export async function consumeResetToken(token: string) {
  const rows = await db
    .update(passwordResets)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(passwordResets.tokenHash, hashResetToken(token)),
        isNull(passwordResets.usedAt),
        gt(passwordResets.expiresAt, new Date()),
      ),
    )
    .returning({ userId: passwordResets.userId });

  const userId = rows[0]?.userId ?? null;
  if (userId) {
    // A fresh token invalidates every other open one for that account.
    await db
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(and(eq(passwordResets.userId, userId), isNull(passwordResets.usedAt)));
  }
  return userId;
}

/** Writes the new hash and closes every session opened before it. */
export async function storePassword(userId: number, passwordHash: string) {
  await db.update(users).set({ passwordHash }).where(eq(users.id, userId));
  await db.delete(sessions).where(eq(sessions.userId, userId));
}
