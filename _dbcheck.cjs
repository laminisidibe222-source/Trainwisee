// Read-only diagnostic: which database does the app point at, and who is in it?
const fs = require('fs');
const path = require('path');

const envText = fs.readFileSync(path.join('C:/Users/B.T.M/Desktop/TRW', '.env'), 'utf8');
const line = envText.split(/\r?\n/).find((l) => l.startsWith('DATABASE_URL='));
const url = line.slice('DATABASE_URL='.length).trim().replace(/^["']|["']$/g, '');
const parsed = new URL(url);
console.log('host:', parsed.host);
console.log('database:', parsed.pathname.replace('/', ''));

const { neon } = require('C:/Users/B.T.M/Desktop/TRW/node_modules/@neondatabase/serverless');
const mask = (email) => {
  const [name, domain] = String(email).split('@');
  return `${name.slice(0, 2)}***@${domain}`;
};

(async () => {
  const sql = neon(url);

  const tables = await sql`select table_name from information_schema.tables where table_schema='public' order by table_name`;
  console.log('tables:', tables.map((r) => r.table_name).join(', '));

  const cols = await sql`select column_name from information_schema.columns where table_name='users' order by ordinal_position`;
  console.log('users columns:', cols.map((r) => r.column_name).join(', '));

  const users = await sql`select id, email, name, created_at from users order by created_at`;
  console.log('users:', users.length);
  for (const u of users) {
    console.log(' -', u.id, mask(u.email), '|', u.name || '(no name)', '|', String(u.created_at).slice(0, 10));
  }

  try {
    const subs = await sql`select count(*)::int as n from subscriptions`;
    console.log('subscriptions rows:', subs[0].n);
  } catch (e) { console.log('no subscriptions table'); }
})().catch((err) => {
  console.error('DB error:', err.message);
  process.exit(1);
});
