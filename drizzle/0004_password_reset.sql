-- Récupération de compte : jetons à usage unique, stockés hachés (SHA-256).
create table if not exists "password_resets" (
  "id" text primary key not null,
  "user_id" integer not null,
  "token_hash" text not null unique,
  "ip_hash" text,
  "expires_at" timestamp not null,
  "used_at" timestamp,
  "created_at" timestamp default now() not null
);

alter table "password_resets"
  add constraint "password_resets_user_id_users_id_fk"
  foreign key ("user_id") references "users"("id") on delete cascade;

create index if not exists "password_resets_user_idx" on "password_resets" ("user_id", "created_at");
