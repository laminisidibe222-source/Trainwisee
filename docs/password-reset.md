# Récupération de mot de passe — TrainWise

Un utilisateur qui oublie son mot de passe clique sur **« Mot de passe oublié ? »**
(page de connexion) → reçoit un lien par e-mail → choisit un nouveau mot de passe →
est connecté directement.

## Le parcours

| Étape | Route | Fichier |
| --- | --- | --- |
| Demande | `POST /api/auth/forgot { email }` | `server/app.ts` |
| Émission | Jeton 32 octets, **stocké haché** (SHA-256), 45 min, usage unique | `server/reset.ts` |
| Changement | `POST /api/auth/reset { token, password }` → consomme, écrit le hash, **supprime toutes les sessions**, en ouvre une neuve | `server/reset.ts` |
| E-mail | HTML + texte, lien `/reset?token=…` | `server/mail.ts` |
| Pages | `/forgot` et `/reset` | `src/components/ForgotPage.tsx`, `ResetPage.tsx` |

## Les trois règles appliquées

1. **Réponse identique** que l'adresse existe ou non (`200` + même message). Sinon
   l'écran devient un annuaire de clients.
2. **Jeton haché en base**, usage unique, 45 minutes, et toute nouvelle demande périme
   les jetons ouverts. Même message pour « inconnu », « expiré » et « déjà servi ».
3. **Sessions tuées.** Les sessions TrainWise sont opaques et stockées en Postgres :
   une réinitialisation les supprime toutes, puis en ouvre une seule. Pas besoin de
   claim dans un JWT — c'est plus simple que sur SenAgro.

Limites en base (`password_resets`) : cooldown 60 s, 5 demandes / 24 h par compte,
8 / heure et par IP (**IP hachée salée**, jamais en clair).

## Activer l'envoi réel (aucun domaine nécessaire)

Transport choisi par variable d'environnement, dans cet ordre :

| Variable | Ce qu'il faut | Domaine ? |
| --- | --- | --- |
| `BREVO_API_KEY` | une **adresse expéditrice vérifiée** dans Brevo | **non** (recommandé) |
| `SMTP_URL` | Gmail + mot de passe d'application (2FA) | **non** |
| `RESEND_API_KEY` | domaine vérifié | oui |
| *(rien)* | mode `console` : le lien s'écrit dans les logs | — |

```bash
# Brevo (gratuit, 300 e-mails/jour), sans domaine :
BREVO_API_KEY=xkeysib-...
MAIL_FROM="TrainWise <monadresse@gmail.com>"
APP_URL=https://trainwisee.vercel.app
```

`APP_URL` fixe la racine des liens. **Tant qu'aucune clé n'est posée, un utilisateur
réel ne reçoit rien** : la page dit « si un compte existe, le lien vient de partir »
et rien n'arrive (le lien est dans les logs Vercel).

## Migration base

```bash
psql "$DATABASE_URL" -f drizzle/0004_password_reset.sql
```

Purement additif : une table, rien de supprimé, les mots de passe existants restent
valables. Le schéma Drizzle (`src/db/schema.ts`, `passwordResets`) est à jour pour
`npm run db:push`.

## Vérifié de bout en bout (local, mail en mode console)

- Lien valide → `200` + session neuve → arrivée sur `/app`.
- Ancien mot de passe après reset → `401` ; nouveau → `200`.
- **Ancien cookie de session après reset → `401`** sur `/api/blueprints`, `me.user = null`.
- Nouveau cookie → `200`.
- Jeton rejoué → `400` ; jeton expiré → `400` ; jeton inventé → `400` (même message).
- Adresse inconnue → `200`, corps identique à une adresse connue.
- Mot de passe de 5 caractères → `400` explicite.
- 390 px : 0 débordement, 0 erreur console.
