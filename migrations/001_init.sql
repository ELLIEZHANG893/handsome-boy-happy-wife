create table users (
  id text primary key,
  email text not null unique,
  display_name text not null,
  password_hash text not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table sessions (
  token_hash text primary key,
  user_id text not null references users (id),
  expires_at timestamptz not null
);

create table groups (
  id text primary key,
  name text not null,
  invite_code text not null unique,
  created_by text not null references users (id),
  created_at timestamptz not null default now()
);

create table group_members (
  group_id text not null references groups (id),
  user_id text not null references users (id),
  role text not null,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create unique index group_members_one_group on group_members (user_id);

create table photos (
  id text primary key,
  group_id text not null references groups (id),
  created_by text not null references users (id),
  kind text not null,
  mime text not null,
  data_base64 text not null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index photos_group_idx on photos (group_id);

create table subjects (
  id text primary key,
  group_id text not null references groups (id),
  created_by text not null references users (id),
  scene text not null,
  vibe text,
  height_cm numeric not null,
  weight_kg numeric not null,
  body_type text,
  skin_tone text,
  face_shape text,
  face_photo_id text,
  half_photo_id text,
  full_photo_id text,
  fit jsonb not null,
  recommendation jsonb not null,
  created_at timestamptz not null default now()
);

create table outfits (
  id text primary key,
  group_id text not null references groups (id),
  subject_id text,
  created_by text not null references users (id),
  title text not null,
  scene text not null,
  reason text not null,
  layers jsonb not null,
  hair jsonb not null,
  fit jsonb not null,
  height_cm numeric,
  weight_kg numeric,
  face_photo_id text,
  created_at timestamptz not null default now()
);

create index outfits_group_idx on outfits (group_id, created_at desc);

create table custom_items (
  id text primary key,
  group_id text not null references groups (id),
  created_by text not null references users (id),
  name text not null,
  category text not null,
  styles jsonb not null default '[]',
  photo_id text not null,
  created_at timestamptz not null default now()
);

create table generation_usage (
  user_id text not null references users (id),
  day date not null,
  count integer not null default 0,
  primary key (user_id, day)
);

insert into users (id, email, display_name, password_hash, is_demo) values
  ('user-xiaomei', 'xiaomei@demo.handsome.local', '小美', 'locked', true),
  ('user-akai', 'akai@demo.handsome.local', '阿凯', 'locked', true);

insert into groups (id, name, invite_code, created_by) values
  ('group-demo', '小美和阿凯', 'HAPPY7', 'user-xiaomei');

insert into group_members (group_id, user_id, role) values
  ('group-demo', 'user-xiaomei', 'owner'),
  ('group-demo', 'user-akai', 'member');
