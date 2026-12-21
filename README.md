# TrainWise

**Your body, decoded.** Answer a short quiz about your body, training and diet and get a
12-week training split, calorie and macro targets, a recovery protocol and a roadmap —
generated server-side and stored in Neon.

- Landing page + 4-step wizard + blueprint result, React 18 + TypeScript + Tailwind
- Express API with first-party email/password auth and httpOnly session cookies
- Neon Postgres through Drizzle ORM (`@neondatabase/serverless`, HTTP driver)
- Deterministic rules engine for the plan (`server/plan.ts`) — same input, same blueprint

## Requirements

- Node 20+
- A [Neon](https://neon.tech) project (the free tier is enough)

## Setup

```bash
npm install
cp .env.example .env        # then paste your Neon connection string
npm run db:push             # create users, sessions, profiles, blueprints, checkins, subscriptions
npm run db:check            # verify the URL, list tables, row counts and indexes
npm run dev                 # API on :8787, site on :3001 with /api proxied
```

`DATABASE_URL` comes from Neon → your project → **Connect** → the `postgresql://…`
URI. Use the **pooled** host (it ends in `-pooler`).

`db:push` is the fast path for a fresh database. The initial DDL is also committed in
`drizzle/` (tables, unique keys, indexes), so a deployed environment can use
`npm run db:migrate` instead of guessing.

If `db:push` offers to truncate tables, stop: that means the schema changed in a
destructive way. Review the generated SQL with `npm run db:generate` instead.

### Environment

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Neon connection string. Server-only — it is never sent to the browser. |
| `API_PORT` | no | Express port, default `8787`. Vite proxies `/api` here. |

Everything else in `.env.example` is a placeholder for features that are not built yet
(Clerk, Stripe, an LLM provider). Leaving them empty is correct.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | API (tsx watch) + Vite together |
| `npm run dev:api` / `dev:web` | one side only |
| `npm run build` | typecheck + production bundle in `dist/` |
| `npm start` | API only; also serves `dist/` when it exists |
| `npm run typecheck` | web **and** server typecheck |
| `npm test` | plan-engine unit tests (`node:test`, no database needed) |
| `npm run db:push` | apply `src/db/schema.ts` to Neon |
| `npm run db:check` | read-only connection test: host, latency, tables, rows, indexes |
| `npm run db:studio` | Drizzle Studio against the same database |

## API

| Route | Auth | Purpose |
|---|---|---|
| `POST /api/auth/signup` | — | email + password → account + session cookie |
| `POST /api/auth/login` | — | session cookie |
| `POST /api/auth/logout` | — | destroy the session row and clear the cookie |
| `GET /api/auth/me` | — | current user, or `null` |
| `POST /api/blueprint` | yes | validate profile, generate plan, upsert profile, insert blueprint |
| `GET /api/blueprints` | yes | your last 20 blueprints |
| `GET /api/dashboard` | yes | signed-in home: totals, latest plan, recent plans |
| `GET /api/blueprint/:id` | yes | one blueprint (404 if it is not yours) |
| `GET /api/health` | — | liveness + `select 1` against Neon |
| `GET /api/overview` | — | public counters and goal mix |

## Joint adaptations

The wizard lets you flag knees, hips, lower back, shoulders, wrists/elbows or neck.
`server/plan.ts` keeps a substitution table per joint: the movement pattern stays
(squat, hinge, press, pull) while the loading or range changes — a flagged knee
turns `Back squat` into `Box squat to parallel`, a flagged lower back turns
`Conventional deadlift` into `Trap-bar deadlift`, and so on. Every swap is
returned in `trainingPlan.substitutions` as `{ from, to, injury }`, so the plan
view can show exactly what changed and why. `npm test` asserts that a clean
profile gets the untouched split, that injuries never leave a day below three
exercises, and that overlapping injuries record each swap once.

## Security notes

- Passwords: `scrypt` with a per-user salt, compared with `timingSafeEqual`.
- Sessions: 32-byte random token in an `httpOnly`, `SameSite=Lax` cookie; the database
  stores only the SHA-256 of the token, so a leaked dump cannot be replayed.
- The connection string is imported only by `server/` and `drizzle-kit`; the browser
  talks to `/api`. There is no fallback credential, so a missing `DATABASE_URL`
  fails loudly.
- Owner-scoped reads answer `404`, not `403`, so blueprint ids are not enumerable.
- Rate limiting on signup/login is in-memory per process — fine for one instance,
  replace it with Redis if you scale horizontally.

## Deploying

### Vercel (frontend + API in one project)

`api/[...path].ts` exports the same Express app as a Vercel Node function, so every
`/api/*` call is handled by the real backend — no separate API host and no CORS.

1. Import the repository into Vercel. `vercel.json` already sets the build command
   (`npm run build`), the output directory (`dist`) and a 30 s function timeout.
2. In **Project → Settings → Environment Variables**, add `DATABASE_URL` (the pooled
   Neon string) for Production, Preview and Development. Without it the functions
   start and then fail with a clear message.
3. Deploy. `/api/health` should answer `{"ok":true,"db":"up"}`.

Cookies are `Secure` automatically because Vercel sets `NODE_ENV=production`.
`express` trusts exactly one proxy hop there, so rate limiting sees the real client IP.

### Any Node host (Render, Railway, Fly)

`npm run build` then `npm start` — the API serves `dist/` itself, one process, no
proxy. Set `NODE_ENV=production` and `DATABASE_URL` in the host's environment.


## Landing 3D — expérience en 7 états (`/`)

La page publique est une expérience WebGL plein écran pilotée par le scroll,
sur le modèle d'une landing « design engineer » (portail sonore, chapitres
numérotés, caméra qui voyage dans une seule scène).

- `src/sections/Landing3D.tsx` — l'overlay HTML : rideau de chargement, barre
  haute (logo, compteur `00 / 06`, langue, CTA), 7 chapitres (intro + 6) qui
  s'affichent/se masquent selon l'état, sommaire cliquable, indication
  « Défiler », curseur personnalisé. Textes FR/EN dans le fichier ; l'intro
  réutilise les clés i18n `hero3.*` et `camp.sample`.
- `src/three/ExperienceScene.tsx` — la scène three.js (React Three Fiber),
  **photographique** : chaque station est une vraie photo posée en profondeur
  (`PhotoWall`, fondue selon l'état) — stade de nuit pour 00/01, séance de
  force pour 02, course à l'aube pour 03/04 et 06, étirements pour 05 — et les
  objets 3D sont des tirages photo encadrés (cadre métal PBR, reflets HDRI) :
  un grand tirage détaché devant le stade (00/01), nuage de 46 tirages réels
  traversé par la caméra (02, recadrages UV différents par carte), blueprint
  12 semaines sur sol béton texturé avec barres acier et courbe laiton (03/04),
  trois tirages encadrés force / nutrition / récupération (05), tirage final
  course à l'aube devant le stade (06). Plus poussière et brouillard.
- `public/lx/` — `env.hdr` (studio HDRI) et les cartes béton (couleur, normale,
  rugosité) : Poly Haven, licence CC0. Les photos sont celles déjà présentes
  dans `public/images/` (Pexels). Aucune image générée, aucun asset inventé.
- `src/three/experienceStore.ts` — état mutable `exp` partagé overlay ↔ scène
  (`target` = état continu 0..6, `smooth` lissé dans `useFrame`, pointeur,
  `reduced`). Zéro re-render React au scroll.
- `src/landingx.css` — tout l'overlay (préfixe `.lx-`), tokens en tête de
  fichier, `body.lx-on` pour le fond encre.

Fonctionnement : `.lx-spacer` fait 880 vh (760 vh sur mobile) ; le scroll
normalise la position en état 0..6 → chapitre arrondi affiché + compteur. La
caméra interpole entre les points clés `CAM` (paysage) ou `CAM_P` (portrait,
stations cadrées dans le haut de l'écran). La scène (~220 Ko gzip) est chargée
en `React.lazy` après l'overlay. `prefers-reduced-motion` : plus d'animations
d'inactivité ni de parallaxe, transitions instantanées. Les fonds photo sont
en `toneMapped={false}` et sans brouillard pour garder leurs couleurs réelles.

L'ancienne landing (`src/sections/LandingPage.tsx`, `landing3.css`,
`HeroDawn.tsx`) reste dans le dépôt mais n'est plus montée par `App.tsx`.


## Landing « crépuscule » (archive)

La page publique vit dans `src/sections/LandingPage.tsx` (classes `.tw3`) et
`src/landing3.css`. Le hero est une illustration vectorielle plein écran
(`src/sections/HeroDawn.tsx` : ciel violet → magenta → or, crêtes, lac, pins),
sans image externe. La sculpture 3D du plan hebdomadaire est descendue dans la
section « aperçu » (`.tw3-stage`), et reste coupée sous `prefers-reduced-motion`
via le bouton « mouvement » de la barre de navigation.


## Thème crépuscule (espace connecté)

Après la landing, toutes les pages connectées (**auth, dashboard, programmes,
wizard, blueprint**) partagent la palette crépuscule : fond violet profond,
cartes violettes translucides, texte crème, accents or et rose.

- `src/dusk.css` est activé par la classe `dusk` posée sur `<html>` dans
  `App.tsx` dès que la route n'est pas la landing (`html.dusk …`).
- `src/components/dash/theme.ts` (`C`) porte la même palette pour les
  graphiques et les styles inline.
- Le hero de la landing utilise une photo de stade de nuit (`public/images/hero-stadium.jpg`,
  Pexels 30651230) en plein fond, assombrie à gauche derrière le texte, dalle lime à droite.
