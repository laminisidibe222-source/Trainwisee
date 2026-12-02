// Read-only: does the existing account have a password hash, a clerk id, sessions?
const fs = require('fs');
const path = require('path');
const { neon } = require('C:/Users/B.T.M/Desktop/TRW/node_modules/@neondatabase/serverless');

const envText = fs.readFileSync(path.join('C:/Users/B.T.M/Desktop/TRW', '.env'), 'utf8');
const line = envText.split(/\r?\n/).find((l) => l.startsWith('DATABASE_URL='));
const url = line.slice('DATABASE_URL='.length).trim().replace(/^["']|["']$/g, '');
const sql = neon(url);

(async () => {
  const rows = await sql`
    select id, email, name, clerk_id,
           (password_hash is not null) as has_password,
           coalesce(length(password_hash), 0) as hash_len,
           left(coalesce(password_hash, ''), 7) as hash_prefix,
           created_at
      from users
     order by created_at`;

  for (const r of rows) {
    const name = String(r.email).split('@')[0];
    console.log(
      `${r.id} | ${name.slice(0, 2)}***@… | clerk:${r.clerk_id ?? 'null'} | password:${r.has_password ? 'yes (' + r.hash_prefix + '…, ' + r.hash_len + ')' : 'NO'} | ${String(r.created_at).slice(0, 10)}`,
    );
  }

  const sessions = await sql`select count(*)::int as n, max(created_at) as last from sessions`;
  console.log('sessions:', sessions[0].n, '| last:', sessions[0].last ? String(sessions[0].last).slice(0, 19) : 'none');

  const profiles = await sql`select count(*)::int as n from profiles`;
  console.log('profiles:', profiles[0].n);
  const bps = await sql`select count(*)::int as n from blueprints`;
  console.log('blueprints:', bps[0].n);
})();
