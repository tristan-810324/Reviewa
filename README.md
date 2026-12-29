# Reviewa (PERN)

AI reviewer system: mag-u-upload ng typed PDF, magtatanong, at gagawa ng quiz mula sa sariling file, may page reference. Kapag wala sa file, sinasabi nitong **"Wala ito sa reviewer mo."**

PERN stack: **P**ostgreSQL, **E**xpress, **R**eact, **N**ode.

## Ano ang nasa loob

| Folder | Ano ito | Dito mo makikita |
|---|---|---|
| `backend/src/` | Lahat ng code ng Express API | Tingnan ang `docs/ARCHITECTURE.md` |
| `backend/src/routes/` | Mga API endpoint, isa-isa | `auth.js`, `documents.js`, `chat.js`, `quiz.js`, `usage.js`, `admin.js` |
| `backend/src/services/` | Lohika ng app at lahat ng SQL | `accounts.js`, `auth.js`, `documents.js`, `chat.js`, `quiz.js`, `usage.js`, `admin.js` |
| `backend/src/rag/` | Paghahanap sa file at paggawa ng sagot | `chunk.js`, `retrieve.js`, `answer.js` |
| `backend/src/db/` | Koneksyon at mga table sa database | `pool.js`, `migrate.js`, `migrations/`, `seeds/`, `mappers.js` |
| `frontend/src/` | React screens (Vite) | Mga page sa `pages/`, mga component sa `components/` |
| `docs/` | Dokumentasyon ng project | `ARCHITECTURE.md` (paano ginawa ang code), `Reviewer System Plan.md` |

### Paano gumagana sa loob

- **Upload:** PDF → kukunin ang text bawat page → hahatiin sa maliliit na piraso (chunks), may page number → sine-save sa database. Status: Processing, Ready, o Failed.
- **Chat:** tanong → hahanapin ang pinakamalapit na chunks ng user → sagot na may page reference. Kung hindi sapat ang tumama, **"Wala ito sa reviewer mo."**
- **Quiz:** pumili ng file → AI ang gagawa ng tanong mula sa piraso ng file → sasagutin mo → ise-save ang score. Hindi nakikita ng browser ang tamang sagot hanggang matapos ang quiz.
- **Admin:** bilang ng users at usage; magtakda ng limit; mag-block ng account. Walang nakikitang files o chat.

## Mga kailangan

1. [Node.js](https://nodejs.org) 20.9 pataas
2. [PostgreSQL](https://www.postgresql.org/download/windows/) 14 pataas
3. (Opsyonal) Gemini API key galing sa Google AI Studio. Kung wala, naka-off ang AI: makikita ang pinakamalapit na bahagi ng file, pero walang quiz.

## Setup (isang beses lang)

1. **Gumawa ng database.** Sa pgAdmin o sa `psql`:
   ```sql
   create database reviewa;
   ```
2. **Gumawa ng `.env`** sa loob ng `backend/`. Kopyahin ang `backend/.env.example` at palitan ang:
   - `DATABASE_URL`: ang password ng PostgreSQL mo
   - `SESSION_SECRET`: kahit anong mahabang random na text
   - `ADMIN_EMAILS`: email mo kung gusto mong admin ang account mo
   - `GEMINI_API_KEY`: opsyonal
3. **I-install ang mga dependencies.** Sa PowerShell, sa folder ng project:
   ```powershell
   cd c:\React-Projects\Rag-PERN
   npm run install:all
   ```
4. **Gawin ang mga table:**
   ```powershell
   npm run db:init
   ```
   Dapat lumabas ang `database ready`.

## Patakbuhin

Dalawang terminal ang kailangan:

```powershell
# Terminal 1: backend (port 3001)
npm run dev:backend

# Terminal 2: frontend (port 5173)
npm run dev:frontend
```

Buksan ang **http://localhost:5173**.

## Mga utos

```powershell
npm run install:all   # i-install ang lahat ng dependencies
npm run db:migrate    # gawin o i-update ang mga table (migrations/)
npm run db:seed       # default settings at test accounts (dev lang)
npm run db:init       # migrate at seed nang sabay
npm run dev:backend   # API server, nagre-restart kapag may binago
npm run dev:frontend  # React app
npm run build         # production build ng frontend (nasa frontend/dist)
npm test              # mga test ng backend
```

Para sa integration test (`backend/tests/api.test.js`), kailangan ang `DATABASE_URL` sa `.env`. Kung wala, nilalaktawan ito.

## Mga limitasyon ng dev version

- **Login ay lokal.** Email at password ay nasa sarili nating database, hindi Supabase.
- **Keyword search lang.** Walang embeddings o pgvector pa.
- **Typed PDF lang.** Ang scanned o larawan ay magiging Failed na may paliwanag.
- **Naka-off ang AI kung walang key.** Ang chat ay magpapakita ng pinakamalapit na bahagi ng file, at ang quiz ay hindi gagana.
- **Hindi pa naka-deploy.**
