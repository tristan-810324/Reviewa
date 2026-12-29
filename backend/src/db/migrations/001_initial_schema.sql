-- Migration 001: mga pangunahing table ng Reviewa.
-- Ligtas patakbuhin nang paulit-ulit ("if not exists"). Ang pagbabago pagkatapos nito ay nasa susunod na file.

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  age_confirmed boolean not null default false,
  is_blocked boolean not null default false,
  -- Bilang ng tanong na nagamit na ng user.
  questions_used integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  filename text not null,
  size_bytes integer not null,
  status text not null check (status in ('processing', 'ready', 'failed')),
  page_count integer,
  error_message text,
  created_at timestamptz not null default now()
);

-- Mga piraso ng text ng bawat PDF, may page number.
create table if not exists chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  page integer not null,
  chunk_index integer not null,
  content text not null
);
create index if not exists chunks_document_idx on chunks (document_id);
create index if not exists chunks_user_idx on chunks (user_id);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  document_id uuid not null references documents(id) on delete cascade,
  role text not null check (role in ('user', 'ai')),
  content text not null,
  sources jsonb not null default '[]',
  not_found boolean not null default false,
  created_at timestamptz not null default now()
);

-- Tamang sagot ay nandito; hindi ito ipinapadala sa browser bago ang quiz.
create table if not exists quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  document_id uuid not null references documents(id) on delete cascade,
  document_name text not null,
  questions jsonb not null,
  created_at timestamptz not null default now()
);

-- Nananatili ang score history kahit mabura ang quiz (quiz_id ay nagiging null).
create table if not exists attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  quiz_id uuid references quizzes(id) on delete set null,
  document_name text not null,
  answers jsonb not null,
  correct integer not null,
  total integer not null,
  score integer not null,
  created_at timestamptz not null default now()
);

-- Isang row lang: ang global na limit ng tanong.
create table if not exists settings (
  id integer primary key default 1 check (id = 1),
  question_limit integer not null default 25
);
