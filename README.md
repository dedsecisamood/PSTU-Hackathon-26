# e-Report

A patient-owned health record for Bangladesh. Lab reports reach the patient's phone with an SMS alert, and every patient gets a QR card with consent codes.

## What's in it

| Who | Where | What they can do |
|---|---|---|
| Public | `/`, `/labs`, `/help`, `/privacy`, `/terms` | Website in English with a Bangla toggle. Labs can request to become partners. |
| Patient | `/login` → `/app` | Sign in with phone + SMS code (no NID). Up to 3 people per number. See every report, add photos/PDFs (blurry photos are refused), keep-forever, delete, "not mine", free plan of 20 documents with optional auto-cleanup, emergency information with per-field on/off, QR card (print, preview, block and replace), doctor share codes, **test trends** (charts of repeat results such as HbA1c), **SMS reminders** for the next test, **send one report by link** (expires after 1 or 7 days, every open logged), "Who saw my record" log, delete account. |
| Lab / clinic staff | `/lab/login` → `/lab` | Find a patient by phone or e-Report ID. First visit: link with a code from the patient's SMS. Create an ID at the counter (with consent) for people without smartphones. Upload a PDF, optionally with up to 3 key results and a "next test due" reminder. **The upload stops if the name on the report doesn't match the account.** Print the QR card. Stats: reports this month, % opened. Managers add/disable staff. |
| Doctor | `/doctor` | No account. Enter the patient's 6-digit code to see the full history for 60 minutes. If the patient has no smartphone, enter the ID from their card and a code is sent to the patient by SMS. |
| Anyone with the card | `/e/<token>` | Emergency information only (only the fields the patient switched on). Every scan is logged. |
| Founder | `/admin` | Key metrics (% of patients who opened a report, "not mine" flags, SMS used), add labs and their managers, pause labs, manage partner requests. |

Rules enforced in code:
- SMS never contains a test name or result (`src/lib/sms.ts`, tested). Bangla SMS fit in one 70-character segment.
- Name on report must match the account (`src/lib/names.ts`, tested), ignoring only case, punctuation and honorifics like Md./Mst./Mrs.
- Full history only with the patient's one-time code. Card shows only chosen emergency fields.
- Every view is logged. Lost cards can be blocked.
- Report files are encrypted with AES-256-GCM before they are written to disk. Codes and session tokens are stored only as hashes.
- No medical advice anywhere in the product. Trends show the lab's own printed range only, no interpretation.
- Reminder SMS go out the day before a test is due, only between 9 am and 8 pm Bangladesh time, and never name the test. The server checks every 15 minutes (set `REMINDERS_ENABLED=false` to turn it off on extra servers).

**Roadmap (not in this release):** Premium and payments, family plan billing, BMDC doctor verification, direct lab-software integration, offline mode, AI Report Insight, insurance and telemedicine integration.

## Run it locally

Needs Node 22+.

```powershell
npm install
npm run seed:demo
npm run dev
```

Open http://localhost:3000. Local development uses an embedded Postgres (PGlite) in `./data`, so you don't need Docker. Stop `npm run dev` before you run a seed script, because only one process can open the local database at a time.

Demo logins (**dummy data only**):
- Patient: phone `01700000001`. With `SMS_DRIVER=console`, the SMS code is printed in the terminal.
- Lab manager: `manager@demo.lab` / `demo-password-1`. Counter staff: `counter@demo.lab` / `demo-password-2`.

Checks:

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

## Live on Vercel

Production: **https://ereport-bd.vercel.app** (Vercel project `ereport`, region Singapore `sin1`).

- **Database:** Neon Postgres (free plan, `ap-southeast-1`), connected through the Vercel Marketplace. Migrations run during each build (`npm run db:migrate`, see `vercel.json`).
- **Files:** private Vercel Blob store `ereport-files` (`sin1`). Every file is encrypted with `FILE_ENCRYPTION_KEY` before upload.
- **Reminders:** Vercel Cron calls `/api/cron/reminders` daily at 04:00 UTC (10:00 Bangladesh time), authorised with `CRON_SECRET`.
- **Deploys:** every push to `main` deploys automatically (the project is connected to the GitHub repository). Manual: `vercel deploy --prod`.
- **Uploads** are limited to 4 MB (Vercel's request limit). Phone photos are shrunk in the browser before upload.

Production settings live in Vercel → ereport → Settings → Environment Variables: `APP_URL`, `APP_SECRET`, `FILE_ENCRYPTION_KEY`, `CRON_SECRET`, `SMS_DRIVER`, plus `SMSNETBD_API_KEY` and `ADMIN_EMAIL` / `ADMIN_PASSWORD` once set. Database and Blob variables are added by the integrations.

## Deploy (Bangladesh VPS)

Patient data is hosted in Bangladesh. One VPS with Docker runs Postgres, the app and Caddy (automatic HTTPS):

```sh
git clone <repo> /srv/ereport && cd /srv/ereport/deploy
cp ../.env.example .env        # fill in every value, see below
docker compose up -d --build
```

In `deploy/.env` set: `DOMAIN`, `APP_URL=https://<domain>`, `POSTGRES_PASSWORD`, `APP_SECRET`, `FILE_ENCRYPTION_KEY`, `SMS_DRIVER=smsnetbd`, `SMSNETBD_API_KEY`, and optionally `SMSNETBD_SENDER_ID`, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_SUPPORT_PHONE`. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the first start only. The admin account is created automatically, and then you remove the password from the file.

Generate secrets with:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Back up nightly with `deploy/backup.sh`, and keep `FILE_ENCRYPTION_KEY` safe in a separate place. **If that key is lost, every stored report is unreadable.**

## Launch checklist

Before **any real patient data**:
- [ ] Independent security test by a BASIS-certified firm.
- [ ] Lawyer review of `/privacy` and `/terms` against the Personal Data Protection Ordinance 2025 (amended Feb 2026). Confirm the data-localisation rule.
- [ ] Signed partner agreements with each lab, plus patient consent forms.
- [ ] Letter to DGHS asking how private labs can link to SHR.
- [ ] Domain, HTTPS, and the support email/phone filled in (`src/lib/site.ts` reads them from env).
- [ ] sms.net.bd account topped up. Optional: approved masking sender ID "eReport". Run one real SMS test per operator (GP, Robi, Banglalink, Teletalk).
- [ ] Backups running and a restore tested once.
- [ ] Blank PVC cards and a card printer at each partner lab (`/lab/card/<id>` prints at 85.6 × 54 mm).

Metrics to watch in `/admin`: 70% or more of patients open a report, and zero unresolved "not mine" reports.

## Tech

Next.js 16 (App Router, server actions) · TypeScript · Tailwind CSS 4 · PostgreSQL via Drizzle ORM (PGlite locally) · Alpha Net sms.net.bd for SMS · Docker + Caddy. The code is structured so records can later map to the BD Core FHIR lab-report profile for SHR.

```
src/app/(site)   public website          src/app/app     patient app
src/app/lab      lab dashboard            src/app/admin   founder admin
src/app/doctor   doctor view              src/app/e       emergency card page
src/app/actions  server actions           src/lib         auth, SMS, crypto, storage
src/i18n/dict.ts every word, English + Bangla
```
