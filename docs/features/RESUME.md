# New features (v18): status

Status (13 Nov 2026, IST): **all five features are built, audited (mocked Gemini) and live in production.**

| | Feature | Status |
|---|---|---|
| A | Homework photo solver (crop → confirm read-back → full solution / hints / check my answer) | Live |
| B | Chapter-wise syllabus (GSEB Class 10 Maths 14 chapters, Science 13; lessons cached for everyone; 3-question quiz) | Live |
| C | Exam prep (original "Board-style practice question written by Mitra", timed, flash-lite marking + code checks) | Live |
| D | Offline (PWA, service worker, IndexedDB lesson library, self-hosted three.js + KaTeX) | Live |
| E | Last year's results (type or scan; on-device OCR; focus plan; progress view) | Live |

Switches, caps and the usage endpoint are documented in ADMIN-GUIDE.md §14.x.

## Code map
- Data: `data/syllabus/gseb-10-maths.json`, `gseb-10-science.json` (verified chapter lists only).
- API: `app/api/solve`, `read`, `lesson`, `exam/bank`, `exam/mark`, `features`, `usage`.
- Client: `components/v18/*` (Homework, Syllabus, Exam, Results, Library, Extras, MathText), `lib/v18store.ts`, `lib/offline.ts`, `lib/ocr.ts`, `lib/v18api.ts`, `lib/i18n18.ts`, `app/v18.css`, `public/sw.js`.
- Server helpers: `lib/features.ts` (switches, caps, token log), `lib/gem.ts` (model fallback with an overall time budget), `lib/mathcheck.ts`.

## Not done yet / next steps
- Exam: no "Hint (−½ mark)" button (shown in the preview, not built).
- A saved chapter pack works offline as text + voice, without its visual.
- Hindi-medium books and classes other than 10 show "coming soon".
- tesseract.js and its eng+guj data load from a CDN on first scan (then cached by the browser).
- Offline mode gives the visual iframe `allow-same-origin` only while offline (needed for cached scripts; accepted risk).
- The remote branch `features` diverged; the v18 work is on `features-v18` (and merged to main).
