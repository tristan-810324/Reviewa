# Reviewa

Plano ng isang AI reviewer system. Pangalan ng system: **Reviewa**.

## 1. Ano ang ginagawa ng system
Mag-a-upload ang estudyante ng PDF reviewer o module. Puwede siyang magtanong at magpagawa ng quiz na **galing sa file niya**, na may page reference. Ang paraan ay tinatawag na **RAG** (Retrieval-Augmented Generation): hahanapin muna ang tamang parte ng file, saka ibibigay sa AI para sumagot.

**Target:** web app na gumagana sa computer at sa browser ng phone. Ang mobile app ay para sa susunod na yugto.

## 2. Users
Dalawa sa unang version. **18 pataas** ang lahat ng user.

| User | Kaya niya | Hindi niya kaya |
|---|---|---|
| Estudyante | Upload, chat, quiz, sariling scores | Makita ang files ng iba |
| Admin | Makita ang dami ng users at usage, magtakda ng limit, mag-block ng abuso | Basahin ang files o chat ng users |

**Target:** college students at board exam reviewees.

**Saka na:** Teacher (mag-share ng reviewer sa klase, gumawa at mag-check ng quiz, makita ang scores).

**Bakit 18+:** ayon sa [Gemini API terms](https://ai.google.dev/gemini-api/terms), 18 pataas lang ang puwedeng gumamit, at bawal ang app na malamang gamitin ng mas bata.

## 3. Scope at limitations

### Scope (kasama sa unang version)
- Web app para sa computer at phone browser
- Login, upload, at delete ng typed na PDF
- Tanong-sagot mula sa file, may page reference
- Multiple-choice quiz at score history
- Simpleng admin dashboard

### Limitations
- Typed PDF lang. Hindi mababasa ang scanned, picture, o sulat-kamay.
- Maaaring hindi maintindihan nang tama ang diagram at table.
- Puwedeng magkamali ang AI, kaya i-check ang page.
- Laman lang ng file ang sinasagot. Hindi ito general chatbot.
- May limit sa laki ng file at dami ng tanong dahil sa free tier.
- Kailangan ng internet.
- Hindi pa nasusubukan ang Taglish.
- Hindi para sa confidential na dokumento.
- Hindi kapalit ng pag-aaral o ng teacher.

## 4. Paano gagamitin ng user
1. Mag-sign up o mag-login
2. Mag-upload ng PDF
3. Maghintay hanggang "Ready" ang status
4. Magtanong sa chat, o pumili ng "Mag-quiz"
5. Tingnan ang sagot, page number, at score

**Mga screen:** Login, Listahan ng files, Upload, Chat, Quiz, Score history, Admin dashboard (admin lang).

## 5. Workflow ng system

### Pag-upload
```
PDF → naka-save sa server (backend/uploads) → kunin ang text bawat page
    → hatiin sa chunks → gawing embedding → i-save sa PostgreSQL → status: Ready
```

### Pagtatanong
```
Tanong → embedding ng tanong → hanapin ang pinakamalapit na chunks ng user
       → ipasa sa Gemini kasama ang tanong → sagot + page number
```
Kung walang sapat na tumamang chunk: **"Wala ito sa reviewer mo."** Walang imbento.

### Quiz
```
Pumili ng file → kumuha ng chunks → gagawa ang AI ng tanong, choices,
tamang sagot, paliwanag, at page → sasagot ang user → ise-save ang score
```

## 6. Features

### Unang version (MVP)
- [ ] Sign up, login, logout
- [ ] Upload at delete ng PDF
- [ ] Status ng file: Processing, Ready, Failed
- [ ] Chat na may page reference
- [ ] "Wala sa reviewer" kapag walang nahanap
- [ ] Multiple-choice quiz na may paliwanag
- [ ] Score history
- [ ] Admin dashboard: users, usage, limits, block
- [ ] Age confirmation (18+) sa sign up
- [ ] Limit sa laki ng file at dami ng tanong

### Saka na
- [ ] Flashcards
- [ ] Balik-aral sa mga madalas na mali
- [ ] "Mahina ka rito" report
- [ ] OCR para sa scanned o picture na module
- [ ] Taglish mode
- [ ] Mobile app (Play Store, App Store)
- [ ] Teacher role

## 7. Programming languages
| Language | Gamit |
|---|---|
| JavaScript (ESM) | Buong app: React screens (frontend) at Express API (backend) |
| SQL | Database, schema, at vector search |
| Python (opsyonal, saka na) | Evaluation o mas malalim na AI |

Ang HTML ay nasa loob ng React components, at Tailwind CSS ang pang-style.

## 8. Tech stack
| Bahagi | Gagamitin |
|---|---|
| Frontend | React gamit ang Vite, at React Router para sa mga pahina |
| Backend | Node.js 20.9 o mas bago, Express 5 |
| Database | PostgreSQL 16 o mas bago, na may pgvector extension |
| Database connection | `pg` (node-postgres) |
| Login | Sariling auth: scrypt para sa password, signed session cookie (HMAC) |
| File storage | Folder sa server (`backend/uploads`) |
| Pagbasa ng PDF | unpdf |
| Upload | multer |
| AI sagot at quiz | Gemini API (Flash model) |
| Embeddings | Gemini Embedding |
| Style | Tailwind CSS |
| Code | VS Code, Git, GitHub |
| Deploy | Hindi pa napagdedesisyunan (tingnan ang seksyon 10 at 15) |

**Arkitektura sa isang tingin:**
```
Browser (React)  →  /api  →  Express (Node.js)  →  PostgreSQL + pgvector
                                    ↓
                       Gemini API (sagot, quiz, embedding)
```

## 9. Database (panimulang disenyo)
| Table | Laman |
|---|---|
| users | id, email, name, password_hash, role (student o admin), is_blocked, questions_used, created_at |
| documents | id, user_id, filename, file_path, status, page_count, error_message, created_at |
| chunks | id, document_id, user_id, page_number, content, embedding vector(768) |
| messages | id, user_id, document_id, role, content, pages, created_at |
| quizzes | id, user_id, document_id, questions, created_at |
| attempts | id, quiz_id, user_id, answers, score, created_at |
| settings | Isang row lang: question_limit (default 25) |

**Mga paliwanag:**
- Ang `users` table ang pumalit sa Supabase Auth at profiles. Dito na naka-save ang password (naka-hash), kaya may `password_hash` na.
- Ang `settings` table ang hawak ng admin limit para sa lahat ng user.
- Ang 768 ay piniling laki ng embedding. Dapat itong tumugma sa setting ng Gemini Embedding model.
- Naka-snake_case ang column names sa database. Gagawing camelCase ng server bago ipadala sa React.

## 10. Pag-deploy (hindi pa final)
Hindi pa napagdedesisyunan kung saan i-deploy ang Reviewa, dahil hindi na Next.js at hindi na Vercel ang default. Kailangan ng tatlong bagay:
1. Hosting para sa Node/Express server.
2. PostgreSQL na may pgvector na naka-connect sa server.
3. Lugar para sa React build at para sa mga naka-upload na PDF.

**Mga tandaan na mananatili:**
- Huwag i-commit ang `.env` at ang `backend/uploads` folder.
- Sa server lang ang mga secret key (`SESSION_SECRET`, `GEMINI_API_KEY`, database URL).
- Kung Vercel pa rin ang gagamitin para sa anumang bahagi, tandaan na may limit ang laki ng request (mga 4.5 MB) at time limit ang functions.

Kapag napili na, dito isusulat ang eksaktong hakbang.

## 11. Security at privacy
- Bawat query sa database ay may filter ng `user_id`, kaya hindi makikita ng user ang files, chats, o quizzes ng iba.
- Naka-hash ang password. Hindi kailanman ibinabalik ang `password_hash` sa anumang response.
- Naka-signed ang session cookie. Kapag na-block ang user, mao-logout siya sa susunod niyang request.
- Hindi nababasa ng admin ang files o chats ng users.
- Sa server lang ang mga secret key.
- Huwag mag-upload ng may personal na impormasyon habang nasa free tier ng Gemini, dahil ginagamit ng Google ang data sa free tier.

## 12. Bayad (tiningnan noong December 2026; puwedeng magbago)
| Serbisyo | Libre | Kailan magbabayad |
|---|---|---|
| Gemini API | Free tier na may rate limit; ginagamit ng Google ang data | Paid tier |
| PostgreSQL at pgvector | Libre (open source), sa sariling makina muna | Depende sa hosting na pipiliin |
| Hosting (server at database) | Depende sa pipiliin | Depende sa pipiliin |
| Google Play | Wala | $25, isang beses |
| Apple App Store | Wala | $99 kada taon |

**Ngayon:** puwedeng ₱0 habang nag-aaral at nagte-test.

**Kung mag-paid sa Gemini:** mula January 1, 2027, ang Gemini 3.8 Flash ay $1.50 input at $7.50 output kada milyong tokens. Tantiya: mga 1 US cent kada tanong. *(I-verify pa sa pricing page bago gamitin ang numerong ito.)*

Ang bagong personal na Play account ay kailangan ng 12 testers sa loob ng 14 na araw bago ma-publish.

Pricing ng Gemini: https://ai.google.dev/gemini-api/docs/pricing

## 13. Mga reference na app
NotebookLM, StudyFetch, Knowt, Turbo AI. Subukan ang iisang PDF sa bawat isa: tama ba ang sagot, itinuturo ba ang pinagkunan, umaamin ba kapag wala sa file, at maayos ba sa Taglish.

## 14. Para sa portfolio at interview
- Live link at GitHub na may README at diagram
- Resulta ng sariling accuracy test
- Kayang ipaliwanag: bakit nag-chunk, paano iniiwasan ang imbento, paano protektado ang files, bakit PERN ang ginamit, at paano gumagana ang login at session

**Sa vibe coding:** paunti-unting ipagawa, ipaliwanag ang code sa sariling salita, sadyang subukang sirain, at mag-commit kapag gumana.

## 15. Hindi pa napagdedesisyunan
- [x] Pangalan: **Reviewa**
- [ ] Saan i-deploy (hosting para sa server at database)
- [ ] Sarili mong idea kung paano pagagandahin kumpara sa mga existing app
- [ ] Typed o scanned ba ang mga module? (kung scanned, isama ang OCR sa MVP)
