-- Migration 002: email verification (OTP) at password reset.
-- Ligtas patakbuhin nang paulit-ulit ("if not exists").

-- Ang mga account na nagawa bago ang email verification ay verified na (default true).
-- Ang bagong sign-up ay sinusulat bilang false hanggang mag-verify ng OTP.
alter table users add column if not exists email_verified boolean not null default true;

-- OTP (6-digit na code) para sa email verification at password reset.
-- Naka-hash ang code, hindi plain text. Isa lang ang aktibo kada user at purpose.
create table if not exists email_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  purpose text not null check (purpose in ('verify', 'reset')),
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists email_codes_user_idx on email_codes (user_id, purpose);
