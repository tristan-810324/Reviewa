# Reviewa: Paano Ginawa ang Code

Ang dokumentong ito ay nagpapaliwanag kung bakit ganito ang estruktura ng project, kung paano dumadaloy ang isang request mula sa browser hanggang sa database, at kung paano magdagdag ng bagong feature.

## 1. Ang buong estruktura

```
Rag-PERN/
├── README.md                     Paano i-setup at patakbuhin ang app
├── package.json                  Mga shortcut command (install:all, dev:backend, ...)
├── .gitignore
├── docs/
│   ├── ARCHITECTURE.md           Ang dokumentong ito
│   └── Reviewer System Plan.md   Plano ng system: ano, para kanino, anong stack
│
├── backend/                      Express API + PostgreSQL
│   ├── package.json
│   ├── .env.example              Template ng .env (kopyahin at lagyan ng totoong values)
│   ├── uploads/                  Naka-save na PDF (hindi naka-commit)
│   ├── tests/                    Automated tests (npm test)
│   └── src/                      LAHAT ng code ng backend ay nandito
│       ├── server.js             Entry point: nagsisimula ng server
│       ├── app.js                Binubuo ang Express app at ikinakabit ang routes
│       ├── config.js             Binabasa ang .env at ginagawang config object
│       │
│       ├── routes/               HTTP endpoints: tumatanggap ng request, nagbabalik ng sagot
│       │   ├── auth.js           signup, login, logout, me
│       │   ├── documents.js      listahan, upload, retry, delete ng PDF
│       │   ├── chat.js           magtanong, listahan ng messages
│       │   ├── quiz.js           gumawa ng quiz, isumite ang sagot, attempts
│       │   ├── usage.js          bilang ng tanong na nagamit
│       │   └── admin.js          users, block, limit (admin lang)
│       │
│       ├── middleware/
│       │   └── guards.js         requireUser at requireAdmin: sino ang naka-login?
│       │
│       ├── services/             Lohika ng app at LAHAT ng SQL
│       │   ├── accounts.js       Sign up, login, hanapin ang user
│       │   ├── auth.js           Password hash, session token, cookie name
│       │   ├── documents.js      Upload, proseso, retry, delete ng PDF
│       │   ├── chat.js           Magtanong at listahan ng messages
│       │   ├── quiz.js           Gumawa ng quiz, tanggapin ang sagot, attempts
│       │   ├── usage.js          Bilang ng tanong na nagamit
│       │   └── admin.js          Listahan ng users, block, limit
│       │
│       ├── rag/                  Paghahanap at sagot mula sa file (walang database)
│       │   ├── chunk.js          Hahatiin ang text bawat page sa maliliit na piraso
│       │   ├── retrieve.js       BM25: hahanapin ang tamang piraso para sa tanong
│       │   └── answer.js         Sagot na may page, o "Wala ito sa reviewer mo."
│       │
│       ├── quiz/
│       │   └── questions.js      Prompt ng quiz, pagpili ng passages, pagsusuri ng sagot
│       │
│       ├── integrations/         Mga tawag sa labas ng app
│       │   └── gemini.js         Tawag sa Gemini API (kung may key)
│       │
│       ├── db/                   Lahat ng tungkol sa database
│       │   ├── pool.js           Koneksyon, query() at withTransaction()
│       │   ├── migrate.js        Nagpapatakbo ng migrations (npm run db:migrate)
│       │   ├── migrations/       Mga SQL file ng table, isa-isa (001, 002, ...)
│       │   ├── seeds/            Default settings at test accounts (npm run db:seed)
│       │   └── mappers.js        Ginagawang JSON ang database row (snake_case → camelCase)
│       │
│       └── lib/                  Maliliit na helper na walang sariling lohika ng app
│           ├── errors.js         AppError: error na may HTTP status (404, 409, 429...)
│           ├── http.js           fail(), isUuid(), readCookie()
│           └── pdf.js            Kinukuha ang text bawat page ng PDF
│
└── frontend/                     React (Vite)
    ├── index.html
    ├── vite.config.js            Ipinapasa ang /api papunta sa backend
    ├── public/assets/mascots/    Mga larawan (naseserve bilang /assets/...)
    └── src/
        ├── main.jsx              Pagsisimula ng React at ng router
        ├── App.jsx               Listahan ng lahat ng routes
        ├── styles.css            Buong CSS
        ├── api/
        │   └── client.js         Iisang function (api) para tumawag sa backend
        ├── context/
        │   └── UserContext.jsx   Sino ang naka-login, para magamit ng lahat ng page
        ├── lib/
        │   ├── format.js         Format ng petsa at laki ng file
        │   └── validation.js     Patakbo ng email, password, at pangalan (pareho sa backend)
        ├── components/
        │   ├── auth/             AuthLayout (balangkas ng auth pages), AuthNotice
        │   ├── layout/           AppShell (sidebar, topbar), LogoutButton
        │   └── ui/               Icon, StatusBadge (generic, walang alam sa data)
        └── pages/
            ├── auth/             Login, Register, ForgotPassword, ResetPassword
            └── *.jsx             Isang file bawat screen ng app (Dashboard, Library, ...)
```

## 2. Ang ibig sabihin ng bawat layer

Ang backend ay hinati sa mga layer. Bawat layer ay may iisang trabaho:

| Layer | Trabaho | Hindi dapat gawin dito |
|---|---|---|
| `routes/` | Basahin at i-validate ang request, tawagin ang service, ibalik ang JSON | SQL at mabigat na lohika |
| `middleware/` | Bantayan ang request bago umabot sa route (naka-login ba? admin ba?) | Negosyo |
| `services/` | Lohika ng app at lahat ng SQL. Nagtatapon ng `AppError` kapag may mali. | Pagbasa ng HTTP request |
| `rag/`, `quiz/` | Pure na lohika ng paghahanap at quiz | Database o HTTP |
| `integrations/` | Tawag sa mga external na serbisyo (Gemini) | Lohika ng app |
| `db/` | Koneksyon, table, at pag-convert ng row | Lohika ng negosyo |
| `lib/` | Maliliit na helper | Anumang bagay na mahirap intindihin |

Ang frontend ay hinati rin:

| Folder | Trabaho |
|---|---|
| `pages/` | Isang file bawat screen. Dito nakikita ang layout at text ng bawat page. |
| `components/ui/` | Mga piraso na puwedeng gamitin kahit saan (icon, badge). |
| `components/layout/` | Ang balangkas ng app: sidebar, logout. |
| `api/` | Iisang lugar para sa lahat ng tawag sa backend. |
| `context/` | Impormasyon na kailangan ng maraming page (ang naka-login na user). |
| `lib/` | Maliliit na helper, tulad ng format ng petsa. |

## 3. Paano dumadaloy ang isang request

Halimbawa: nagtanong ang user sa chat.

```
Browser: pages/Chat.jsx
   │  api("/api/chat", { method: "POST", body })        (api/client.js)
   ▼
app.js                         Ikinabit ang /api at ang routes
   ▼
middleware/guards.js           requireUser: sino ang user? Naka-login ba? Blocked ba?
   ▼
routes/chat.js                 Kinuha ang documentId at question, sinuri ang haba
   ▼
services/chat.js               Hanapin ang reviewer, suriin ang limit, sagutin, i-save
   │  rag/retrieve.js          Hanapin ang tamang piraso ng file
   │  rag/answer.js            Gumawa ng sagot (integrations/gemini.js kung may key)
   │  db/pool.js               SQL: i-save ang mensahe at bawasan ang limit
   │  db/mappers.js            Gawing JSON ang row
   ▼
JSON response ──► Browser: lumalabas ang sagot na may page reference
```

Kung may error sa service (halimbawa 429, naabot na ang limit), itinatapon nito ang `AppError`. Ang `app.js` ang nagpapadala nito sa browser na may tamang status at mensahe, kaya hindi na kailangang mag-`fail()` sa service.

## 4. Mga patakaran sa pagsusulat ng code

1. **Ang `rag/` at `quiz/` ay walang database.** Dahil dito, puwedeng i-test nang walang server at walang API key.
2. **Ang SQL ay nasa `services/` at `db/` lang.** Hindi kailanman nasa `routes/`, `middleware/`, o component ng frontend. Ang route ay tumatawag lang sa service.
3. **Ang frontend ay walang alam sa database.** Ang data ay dumarating galing sa API.
4. **Bawat user ay sarili lang ang nakikita.** Lahat ng query sa documents, messages, quizzes, at attempts ay may filter ng `user_id`.
5. **Ang admin ay hindi nakakabasa ng files o chats ng iba.** Bantayan ito sa anumang bagong admin feature.
6. **Ang mga secret ay nasa server lang.** Ang `SESSION_SECRET` at `GEMINI_API_KEY` ay hindi dapat umabot sa browser.
7. **Pangalan ng file:**
   - Backend: maikli at lowercase, halimbawa `chunk.js`, `guards.js`.
   - Frontend: PascalCase para sa component at page, halimbawa `AppShell.jsx`, `Login.jsx`. Ang helper ay lowercase, halimbawa `client.js`.

## 5. Paano magdagdag ng bagong feature

Halimbawa: "Flashcards."

1. **Table:** gumawa ng bagong file sa `backend/src/db/migrations/` (halimbawa `003_nama.sql`), gamit ang `create table if not exists`. Patakbuhin ang `npm run db:migrate`.
2. **Mapper:** kung may bagong table, idagdag ang `toFlashcard(row)` sa `backend/src/db/mappers.js`.
3. **Lohika:**
   - Kung gumagamit ng database, gumawa ng `backend/src/services/flashcards.js`. Ilagay dito ang SQL, at magtapon ng `AppError` para sa 404, 409, at iba pa.
   - Kung pure lang (walang database), gumawa ng sariling folder sa `backend/src/`, tulad ng `quiz/`.
4. **Route:** gumawa ng `backend/src/routes/flashcards.js`, tapos ikabit ito sa `backend/src/app.js`.
5. **Test:** idagdag ang `backend/tests/flashcards.test.js`. Kung pure na lohika ang laman, hindi kailangan ng database.
6. **Frontend:**
   - Page: `frontend/src/pages/Flashcards.jsx`. Tumawag gamit ang `api()` mula sa `api/client.js`.
   - Route: idagdag sa `frontend/src/App.jsx`.
   - Link sa sidebar: idagdag sa `frontend/src/components/layout/AppShell.jsx`.
7. **Verify:** `npm test` at `npm run build`.

## 6. Mga kilalang gap (hindi pa ayos)

Sinasabi ko ito nang tapat para alam mo kung saan ang susunod na trabaho:

1. **Malalaki ang ilang page.** Ang `Library.jsx` ay halos 330 linya, ang `Quiz.jsx` ay 260, at ang `Chat.jsx` ay 220. Puwedeng hatiin ang bawat isa sa mas maliit na component.
2. **May component na tumatawag sa API.** Ang `AppShell.jsx` at `LogoutButton.jsx` ay tumatawag mismo sa `api()`. Mas malinis kung ang page o context lang ang tatawag.
3. **Walang lint o formatter.** Walang tool na awtomatikong humahanap ng hindi nagamit na code o hindi pare-parehong format.

Naayos na: ang SQL na dating nasa `routes/` ay nasa `services/` na ngayon (`chat`, `quiz`, `admin`, `usage`, `accounts`). Ang `middleware/guards.js` ay tumatawag na sa `services/accounts.js`.

## 7. Ang mga desisyon sa estruktura, at bakit

- **Dalawang folder, `backend/` at `frontend/`.** Bawat isa ay may sariling `package.json`, kaya puwedeng i-install at patakbuhin nang hiwalay.
- **Lahat ng backend code ay nasa `src/`.** Malinaw kung alin ang code at alin ang config, uploads, at tests.
- **Layers na may iisang trabaho.** Kapag may bug sa pag-upload, alam mo agad na `services/documents.js` at `lib/pdf.js` ang titingnan.
- **`integrations/` ay hiwalay.** Kung palitan ang AI provider, sa isang file lang ang babaguhin.
- **`rag/` at `quiz/` ay pure.** Dahil walang database, mabilis at madaling i-test ang mga ito.
- **`api/client.js` ay iisa.** Kung magbago ang paraan ng pagtawag sa server (halimbawa, may bagong header), isang file lang ang babaguhin.
- **`components/ui/` vs `components/layout/`.** Ang `ui/` ay generic, puwedeng gamitin kahit saan. Ang `layout/` ay para sa balangkas ng app lang.

## 8. Mga utos

Tingnan ang [README.md](../README.md) para sa kumpletong hakbang. Ang mga pangunahing utos:

```powershell
npm run install:all   # i-install ang lahat ng dependencies
npm run db:migrate    # gawin o i-update ang mga table
npm run db:seed       # default settings at test accounts
npm run dev:backend   # API server
npm run dev:frontend  # React app
npm run build         # production build ng frontend
npm test              # tests ng backend
```
