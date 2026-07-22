create extension if not exists pgcrypto;

create table items (
  id            uuid primary key default gen_random_uuid(),
  user_id       text not null default 'default',
  image_url     text not null,
  kategorie     text not null,      -- Oberteil | Unterteil | Schuhe | Jacke | Accessoire
  subtyp        text,               -- Hemd, Chino, Sneaker, Guertel, ...
  farbe         text,
  farbfamilie   text,               -- neutral | warm | kalt
  muster        text,               -- uni | gestreift | kariert | gemustert
  material      text,
  formalitaet   int check (formalitaet between 1 and 5),
  waermegrad    int check (waermegrad between 1 and 5),
  saison        text[],             -- Fruehling | Sommer | Herbst | Winter
  notizen       text,
  created_at    timestamptz not null default now()
);

create table outfits (
  id          uuid primary key default gen_random_uuid(),
  user_id     text not null default 'default',
  item_ids    uuid[] not null,
  anlass      text,
  temperatur  numeric,
  begruendung text,
  created_at  timestamptz not null default now()
);

create table feedback (
  id         uuid primary key default gen_random_uuid(),
  outfit_id  uuid not null references outfits(id) on delete cascade,
  bewertung  int not null check (bewertung in (-1, 1)),
  created_at timestamptz not null default now()
);

create index items_user_kat_idx on items (user_id, kategorie);
