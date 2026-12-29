-- Seed ng Reviewa: default settings, at dalawang test account (isang admin at isang student).
-- Ligtas patakbuhin nang paulit-ulit ("on conflict").
--
-- PARA SA LOKAL NA DATABASE LANG. Huwag patakbuhin sa production: may test account na may kilalang password.
--
-- Password ng dalawang test account: Admin123 (naka-hash gamit ang scrypt, tulad ng hash ng app).
-- Pre-verified na ang email, kaya walang OTP.
-- Kapag tumakbo ulit, ibinabalik nito ang password, role, at verification ng test accounts.

-- Default settings ng app: limit ng tanong.
insert into settings (id, question_limit) values (1, 25) on conflict (id) do nothing;

-- Test accounts.
insert into users (name, email, password_hash, role, age_confirmed, email_verified)
values
  ('Test Admin', 'admin@reviewa.test', 'scrypt$PEwL/c65y0adOXedCYipog==$YH6uy05pyB8a9p9tR7MUo4t3k14xlVhrSu+wAR9YAETysqkYK0xac1gijrpOCS4WvB4Y5XAzl4jiW7S/RCX/zQ==', 'admin', true, true),
  ('Test Student', 'student@reviewa.test', 'scrypt$PEwL/c65y0adOXedCYipog==$YH6uy05pyB8a9p9tR7MUo4t3k14xlVhrSu+wAR9YAETysqkYK0xac1gijrpOCS4WvB4Y5XAzl4jiW7S/RCX/zQ==', 'student', true, true)
on conflict (email) do update set
  password_hash = excluded.password_hash,
  role = excluded.role,
  age_confirmed = true,
  email_verified = true,
  is_blocked = false;
