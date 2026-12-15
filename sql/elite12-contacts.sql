-- Adresses des qualifiés ELITE 12 retrouvées hors inscriptions (HC #1, équipiers sans email).
-- RLS activée sans policy : lisible seulement par le serveur. Les adresses ne sont PAS dans ce fichier (dépôt public).
create table if not exists public.elite12_contacts (
  id         bigint generated always as identity primary key,
  membre     text not null unique,  -- « NOM Prénom » exactement comme dans lib/elite12-qualifies.js
  email      text not null,
  created_at timestamptz not null default now()
);
alter table public.elite12_contacts enable row level security;
