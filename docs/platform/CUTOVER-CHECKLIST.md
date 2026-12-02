# רשימת סימון: מעבר האתר לפרויקט seeld-site

מעודכן: 2.12.2026. הסדר וההסברים: `docs/platform/RUNBOOK.md` סעיף ה. פעולות הבעלים: `docs/platform/OWNER-STEPS.md`.
מסמנים פריט רק אחרי שנבדק בפועל. פריט שסומן כבר מופיע עם [x].

## 1. תנאים מוקדמים: החלטות

- [x] הבעלים אישר שדף המסלולים יציג 1,040 מסלולים פעילים במקום 571. (2.12: אושר. נכון ל-2.12 יש 1,044 מסלולים פעילים.)
- [x] הבעלים החליט על תיבת סכמה בטפסים (כל טופס, או רק טופס הפרישה כמו היום). (2.12: כמו היום, רק טופס הפרישה.)
- [x] הבעלים החליט על תוכן מייל הליד לצוות: קישור בלבד, או `api.lead_notify_details` עם `NOTIFY_INCLUDE_PII=true`. (2.12: קישור בלבד. `NOTIFY_INCLUDE_PII` לא מוגדר, וזו ברירת המחדל.)
- [x] הבעלים החליט אם לידים מקבלים מייל אישור. (2.12: לא, בשלב הזה.)
- [x] הבעלים אישר שקרא את גילוי אירוע הפרטיות (`DATA-MIGRATION.md` סעיף 2א). לא חוסם טכנית, אבל נסגר לפני ה-cutover. (2.12: קרא, והחליט למחוק את התמליל המקומי של סשן ההעתקה.)

## 2. סודות קיימים (שמות בלבד)

Supabase seeld-site, Edge Functions → Secrets:
- [ ] `SEELD_SECRET_KEY` (מפתח `sb_secret_*` בשם `automations`)
- [ ] `EDGE_CRON_SECRET` (זהה לערך ב-Vault `edge_cron_secret`)
- [ ] `TURNSTILE_SECRET_KEY`
- [ ] `RESEND_API_KEY`
- [ ] `GOOGLE_AI_API_KEY`
- [ ] `ALLOWED_ORIGINS` (`https://seeld.co.il`, `https://www.seeld.co.il`)
- [ ] `ENV=production`
- [ ] `NOTIFY_FROM` ו-`NOTIFY_TO_INSURANCE`, `NOTIFY_TO_FINANCE`, `NOTIFY_TO_GENERAL` (או שמקבלים את ברירות המחדל)
- [ ] אין `SEELD_ENV` בפרויקט הזה

Supabase seeld-site, Vault:
- [x] `project_url`
- [x] `edge_cron_secret`
- [x] `pii_enc_key`, `national_id_hmac_key`
- [ ] עותקי נאמנות offline של `pii_enc_key` ו-`national_id_hmac_key`

Vercel, Production (מוכנים לשלב 6, עוד לא מופעלים):
- [x] `VITE_SUPABASE_PUBLISHABLE_KEY` של seeld-site בהישג יד (אותו ערך שכבר נמצא ב-`VITE_SITE_SUPABASE_PUBLISHABLE_KEY`)
- [x] `VITE_TURNSTILE_SITE_KEY`

GitHub:
- [x] `vars.SMOKE_SUPABASE_PUBLISHABLE_KEY` (2.12; גם בנייה ה-v2 ב-CI משתמשת בו)
- [ ] `secrets.VERCEL_AUTOMATION_BYPASS_SECRET`: לא נדרש. Preview כבוי לפי כלל העלויות, והבעלים ויתר על `preview-smoke` (סעיף 4).
- [x] Environment `production` עם `SUPABASE_DB_URL`, ו-`vars.PROD_MIGRATORS`

## 3. backend פועל

- [x] Data API: רק `api` ו-`staff`, `max_rows=200`, `extra_search_path=extensions`
- [x] Hook `private.hook_before_user_created` פעיל; הרשמה כבויה; TOTP; Site URL ו-Redirect URLs
- [x] `ops.alert_recipients` עם נמען פעיל אחד לפחות
- [x] פונקציות פרוסות: `lead-intake`, `notify-worker`, `chat-bot`, `health`, `fetch-cma-data`, `staff-invite`
- [ ] SMTP של Resend ב-Auth, ודומיין השולח מאומת ב-Resend
- [ ] CAPTCHA של Auth = Turnstile
- [x] `edge_cron_enabled=true` (2.12)
- [x] `ops.job_runs` מראה `notify-worker` עם `ok=true` ו-`finished_at` (2.12)
- [x] `select status, count(*) from ops.outbox group by status;` בלי `pending` ישנים ובלי `dead` (2.12: `sent` 112 ותו לא)
- [x] `api.health` מחזיר `degraded=false` (2.12)
- [ ] `GET /functions/v1/health` עם `x-cron-secret` מראה שכל שמות הסודות מסעיף 2 מוגדרים
- [x] ריצה של `fetch-cma-data` הסתיימה ב-`ok=true` (ריצה מתוזמנת, 29.11)

## 4. שערים ירוקים

- [x] `ci-ok` ירוק על `main`
- [x] הגנת ענף על `main` דורשת `ci-ok` (כלל `28297038`)
- [ ] PR ה-cutover: `ci-ok` ירוק (כולל `scripts/ci/check-csp-bundle.mjs`)
- [ ] `preview-smoke` ירוק על Preview של PR ה-cutover. 2.12: הבעלים ויתר על השער הזה, כי Preview כבוי לפי כלל העלויות. האימות נעשה ישר בייצור, עם Instant Rollback מוכן. במקומו נבדק ב-2.12 מול seeld-site עם המפתח הציבורי: `cma_board` 1,262, `investment_tracks` 1,044, `cma_funds_latest` 1,448, `blog_posts` 22. preflight של CORS ל-`lead-intake` מ-`https://seeld.co.il` מחזיר 204. בנייה במצב v2 בלי אף אזכור של טוקיו, ו-`check-csp-bundle` עובר גם עם `CUTOVER_DONE=1`.
  - [ ] אורך `/api/funds` = `totalFunds` של `/api/fund-status` (1,442)
  - [ ] אף רשימה לא עוצרת בדיוק על 200 או 1,000
  - [ ] `/api/tracks` ו-`/api/board` מחזירים יותר מ-200 שורות
  - [ ] ה-CSP תואם לפרויקטים שהבאנדל קורא אליהם
- [ ] Preview במצב legacy: `/api/board`, `/api/funds`, `/api/tracks`, `/api/company-map`, `/api/fund-status` עונים 200 עם נתונים

## 5. חזרות (dry runs)

- [ ] בדיקות זהות יום 3 על ענף (`IDENTITY.md` §7): הזמנה, שליחה חוזרת, השבתה ואז refresh נכשל, הפעלה ואז כניסה, break-glass, הזמנת `client` נדחית
- [ ] תרגיל kill switch: `intake_enabled=false` מחזיר 423 בטופס, והחזרה ל-`true`
- [ ] ליד בדיקה על Preview v2 (עם `ALLOWED_ORIGINS` שכולל את ה-Preview): לחיצה כפולה = ליד אחד; מייל הגיע לתיבה הנכונה
- [ ] `migrate.yml` עם `dry_run=true` עבר
- [ ] תרגיל Instant Rollback ב-Vercel הושלם בפחות מ-5 דקות
- [ ] הערכים הנוכחיים של `VITE_SUPABASE_URL` ו-`VITE_SUPABASE_ANON_KEY` (טוקיו) נרשמו במקום פרטי של הבעלים, לצורך rollback

## 6. המעבר

- [x] PR אחד מסיר מ-`vercel.json` את `https://lvifatyksqizwcutfbqp.supabase.co` ואת `wss://lvifatyksqizwcutfbqp.supabase.co` (PR #90, `main` = `44a35d6`, 2.12)
- [x] Vercel Production: `VITE_SEELD_BACKEND=v2` (2.12)
- [x] Vercel Production: `VITE_SUPABASE_URL=https://qxhpolktdfgcbxtfxgov.supabase.co` (2.12)
- [x] Vercel Production: `VITE_SUPABASE_PUBLISHABLE_KEY` (2.12, המפתח `sb_publishable_*` של seeld-site)
- [x] Vercel Production: `VITE_SUPABASE_PROJECT_ID=qxhpolktdfgcbxtfxgov` (2.12)
- [x] Vercel Production: `VITE_TURNSTILE_SITE_KEY` (היה קיים מ-22.11)
- [x] Vercel Production: `VITE_SUPABASE_ANON_KEY` של טוקיו הוסר. בפועל המשתנה לא היה קיים; המפתח של טוקיו ישב ב-`VITE_SUPABASE_PUBLISHABLE_KEY` והוחלף
- [x] אין משתנה סודי ב-Vercel (כל ה-`VITE_*` ציבוריים)
- [x] ה-PR מוזג ל-`main`, והפריסה לייצור הסתיימה ב-Ready (`dpl_D3xwJmFgAFh1fb2o9mHpWU7c4LDW`, 14:19Z)
- [x] `migrate.yml`: לא נדרש, אין מיגרציה חדשה

**לקח מהמעבר (2.12):** פריסה שנוצרה ב-14:12, אחרי `VITE_SEELD_BACKEND=v2` ולפני החלפת שלושת המשתנים האחרים, רצה במצב v2 מול טוקיו והחזירה 406 → `{"error":"unavailable"}` בכל `/api/*` במשך כ-7 דקות, עד שהפריסה של 14:16 החליפה אותה. **לפעם הבאה: מחליפים את כל המשתנים יחד, ורק אז פורסים פעם אחת.**

## 7. אימות אחרי המעבר

- [ ] `npm run health -- https://seeld.co.il` ירוק
- [ ] `npm run smoke -- https://seeld.co.il` ירוק
- [x] אין בקשה ל-`lvifatyksqizwcutfbqp` ואין ל-`ipapi.co` בדפדפן (2.12: הבאנדל החי מפנה רק ל-`qxhpolktdfgcbxtfxgov`, 3 אזכורים ב-4 קבצים; ה-CSP בלי טוקיו)
- [x] ליד בדיקה מ-`/contact` (2.12 17:20Z; קלוד מילא, הבעלים לחץ "שלחו פנייה"): ליד אחד ב-`crm.leads` (`kind=contact`, `status=new`, `suspect=false`, הסכמה נרשמה), שורת outbox `lead.created` עברה ל-`sent` תוך 41 שניות, ניסיון אחד, בלי שגיאה. המייל: לא נמצא ב-Gmail הפרטי של הבעלים (הנמען הוא תיבת הסוכנות לפי סודות `NOTIFY_*`); הבעלים מאשר קבלה בתיבה. לחיצה כפולה לא בוצעה (נשלח פעם אחת)
- [ ] טופס ביטוח וטופס פנסיה: `{ok:true}`, מייל לתיבה הנכונה
- [ ] הצ'אט: פאנל הקשר מוצג (או תשובה, אם חובר ל-`chat-bot`)
- [x] `/api/board` = 1,262 שורות (2.12; הרשימה אמרה 1,257, הנתונים התעדכנו)
- [x] `/api/tracks` = 1,044 מסלולים (2.12; הרשימה אמרה 1,040). `/investment-tracks` מחזיר 200; הטקסט "נכון ל-" לא נבדק
- [x] `/api/funds` = 1,448 = `totalFunds` (2.12; הרשימה אמרה 1,442)
- [x] `/blog` = 200, 66 כתובות בלוג ב-sitemap (2.12)
- [x] `api.health`: `degraded=false` (2.12)
- [x] GitHub: `vars.HEALTH_URL=https://qxhpolktdfgcbxtfxgov.supabase.co/functions/v1/health` (היה מוגדר)
- [x] GitHub: `vars.CUTOVER_DONE=1` (הוגדר 2.12 17:06Z, **לפני** ליד הבדיקה, בהוראת הבעלים "תעשה מה שצריך". סדר הצעדים שונה בכוונה: המשתנה רק מחמיר את ה-CI נגד חזרה לטוקיו, ואינו תלוי במסלול הכתיבה)
- [x] ניטור צמוד 60 דקות (2.12, בדיקה חוזרת 17:0xZ: כל דפי הנתונים 200 עם אותן ספירות, `health` 200, בית 200, `www` 308)
- [ ] `site-watch` ירוק 24 שעות
- [x] **מסלול הכתיבה הוכח** 2.12 17:20Z עם ליד הבדיקה (ראו למעלה). עד אז היו ב-`crm.leads` של פרנקפורט 0 שורות

## 8. מתי עושים rollback

מבצעים את `RUNBOOK.md` סעיף ה.4 מיד, אם בחלון של 24 השעות מתקיים אחד מאלה:
- [ ] טפסים לא נשלחים (403, 503 או ניתוק) יותר מ-15 דקות, ואין תיקון ברור של סוד או של `ALLOWED_ORIGINS`.
- [ ] דף ראשי (בית, צור קשר, לוח תשואות, מסלולים, בלוג) לא נטען, או מחזיר נתונים חסרים או קטועים.
- [ ] בקשה נחסמת ב-CSP ושוברת דף.
- [ ] `degraded=true` שלא נפתר תוך 30 דקות.
- [ ] חשד לחשיפת מידע או לגישה לא מורשית (במקביל: הודעה מיידית לבעלים).

אחרי rollback: להחזיר את משתני טוקיו ב-Vercel, revert ל-PR, למחוק `CUTOVER_DONE` אם הוגדר, ולבדוק `npm run health` ו-`npm run smoke`.
