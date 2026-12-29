-- Migration 003: Google sign-in.
-- Ang account na galing sa Google ay walang password, kaya puwedeng null ang password_hash.
-- Ang google_id ay ang "sub" ng Google account (hindi nagbabago kahit mabago ang email).
-- Ligtas patakbuhin nang paulit-ulit.

alter table users alter column password_hash drop not null;
alter table users add column if not exists google_id text unique;
