# Database Setup ng Reviewa (PostgreSQL)

Gabay para mag-setup ng database sa PostgreSQL (pgAdmin) nang manual, kung hindi mo gusto ang `npm run db:init`.
Pareho lang ang resulta ng dalawa.

**Pinakamadali:** kung may Node.js ka, sa folder na `backend` patakbuhin ang:

```
npm run db:init
```

Kung gusto mo ng manual, sundin ang mga hakbang sa baba, **sa eksaktong pagkakasunod**.

---

## Hakbang 1: Gawin ang database

1. Buksan ang **pgAdmin** at kumonekta sa server na `localhost` (ang `postgres` user).
2. Right-click ang **Databases** → **Create** → **Database...**
3. Pangalan: `reviewa`. I-click ang **Save**.

Kung nandiyan na ang `reviewa`, laktawan ito.

---

## Hakbang 2: Buksan ang Query Tool sa `reviewa`

1. I-click ang database na **reviewa** sa kaliwa (dapat ito ang napili).
2. Pindutin ang **Tools → Query Tool** (o Ctrl+Shift+Q).
3. Sa Query Tool, pindutin ang **folder icon** (Open File) o Ctrl+O.

**Tandaan:** laging `reviewa` ang dapat napili, hindi `postgres`.

---

## Hakbang 3: Patakbuhin ang mga file na ito, isa-isa, sa pagkakasunod

Para sa bawat file: buksan ito sa Query Tool, pindutin ang **F5** (o ang Play button), at hintayin ang
"Query returned successfully" sa ibaba.

| # | File (nasa loob ng `backend/src/db/`) | Ano ang ginagawa |
|---|---|---|
| 1 | `migrations/001_initial_schema.sql` | Gumagawa ng mga pangunahing table |
| 2 | `migrations/002_email_verification.sql` | Dinadagdag ang email verification at OTP table |
| 3 | `seeds/001_seed.sql` | Default na limit ng tanong, at dalawang test account (admin at student) |

---

## Hakbang 4: Itala na tapos na ang migrations

Hindi nito nalalaman na manual mo itong pinatakbo, kaya ilagay ito para hindi na ulitin ng `npm run db:migrate` sa hinaharap.

Sa Query Tool (naka-`reviewa` pa rin), i-paste ito at pindutin ang F5:

```sql
create table if not exists schema_migrations (
  name text primary key,
  applied_at timestamptz not null default now()
);

insert into schema_migrations (name)
values ('001_initial_schema.sql'), ('002_email_verification.sql')
on conflict (name) do nothing;
```

---

## Hakbang 5: I-check na tama ang lahat

I-paste ito sa Query Tool at pindutin ang F5. Dapat kapareho ng nasa "Inaasahang resulta" ang lalabas.

```sql
select
  (select count(*) from schema_migrations)                           as migrations,
  (select count(*) from users)                                       as users,
  (select count(*) from users where role = 'admin')                  as admins,
  (select count(*) from settings)                                    as settings_rows,
  (select count(*) from information_schema.tables
    where table_schema = 'public' and table_name = 'email_codes')    as email_codes_table;
```

**Inaasahang resulta:**

| migrations | users | admins | settings_rows | email_codes_table |
|---|---|---|---|---|
| 2 | 2 | 1 | 1 | 1 |

Kung mas marami ang `users` dahil may ginawa ka nang account, normal lang iyon.

---

## Mga test account

| Email | Password | Role |
|---|---|---|
| `admin@reviewa.test` | `Admin123` | admin |
| `student@reviewa.test` | `Admin123` | student |

Pareho silang pre-verified, kaya diretso na silang makakapag-login.

---

## Kung may error

- **"relation already exists":** ayos lang. Ibig sabihin, nandiyan na ang table. Ituloy lang ang susunod na hakbang.
- **"database does not exist":** hindi ka nakakonekta sa `reviewa`. Gawin muli ang Hakbang 1.
- **Ang Query Tool ay naka-`postgres`:** isara ito at buksan ulit sa `reviewa`.

---

## Kung gusto mong gawin ito sa terminal (psql)

Sa folder na `backend`, patakbuhin ang bawat file gamit ang psql:

```
psql -U postgres -d reviewa -f src/db/migrations/001_initial_schema.sql
psql -U postgres -d reviewa -f src/db/migrations/002_email_verification.sql
psql -U postgres -d reviewa -f src/db/seeds/001_seed.sql
```

Tapos gawin ang Hakbang 4 at 5.

---

## Para sa mga susunod na pagbabago

Gumawa ng bagong file sa `backend/src/db/migrations/` (halimbawa `003_nama.sql`), at patakbuhin ang `npm run db:migrate`.
Kung manual ka, idagdag din ang pangalan ng file sa `schema_migrations` (Hakbang 4).
