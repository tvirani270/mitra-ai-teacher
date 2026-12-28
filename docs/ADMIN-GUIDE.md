# Mitra AI Teacher: Admin & Developer Guide

> **Applies to:** live version **v15** (commit `0bab87a`, deployed 12 Nov 2026 IST)
> **Live site:** https://mitra-ai-teacher.vercel.app
> **Repository:** `github.com/MitGhevariya/mitra-ai-teacher` (branch `main`)
> **Audience:** the administrator or developer who runs, changes or takes over Mitra.
> **Secrets:** this document never contains API keys, tokens or other secret values. Environment variables are listed by **name** only.

---

## Table of contents

1. [Overview](#1-overview)
2. [Tech stack](#2-tech-stack)
3. [Folder and file map](#3-folder-and-file-map)
4. [Architecture](#4-architecture)
5. [Flows (with diagrams)](#5-flows)
6. [API reference](#6-api-reference)
7. [External services, models, costs and quota](#7-external-services-models-costs-and-quota)
8. [Environment variables](#8-environment-variables)
9. [Prompts and built-in content](#9-prompts-and-built-in-content)
10. [The 3D scene, the whiteboard and the templates](#10-the-3d-scene-the-whiteboard-and-the-templates)
11. [Client storage (browser)](#11-client-storage-browser)
12. [Development workflow](#12-development-workflow)
13. [Version history](#13-version-history)
14. [Admin operations (how-to)](#14-admin-operations-how-to)
15. [Troubleshooting](#15-troubleshooting)
16. [Known limitations and launch checklist](#16-known-limitations-and-launch-checklist)
17. [Appendix: glossary and dead code](#17-appendix)

---

## 1. Overview

**Mitra** is an AI teacher for Indian school students. A student types or speaks a question in **Gujarati, Hindi or English**. Mitra answers it the way a patient teacher would:

- a **written answer** in the chat, with maths (LaTeX) and chemistry formulas;
- a **spoken answer**, read sentence by sentence, with a 2D teacher avatar whose mouth moves in time with the words (lip-sync);
- a **visual** on a side panel: a rotatable **3D model** (heart, eye, atom and so on), a **whiteboard drawing** that appears stroke by stroke (onion cell, leaf, water cycle, Pythagoras), a subject **template** (history map and timeline, maths graph, chemistry equation, civics flow chart, language passage) or a generated **SVG diagram**.

| Item | Value |
|---|---|
| Target users | Students of **Class 1–12**; boards GSEB, CBSE, ICSE, Other |
| Languages | ગુજરાતી (Gujarati), हिन्दी (Hindi), English, plus "Match my speech" (auto-detect) |
| Main features | Typed Q&A with voice, **Live voice** conversation (Gemini Live), **Scan** a book page, **Live book** (camera or screen stream), **Upload** a photo, a 3D model library, adaptive re-explanation when the student is confused, chat **History** |
| Accounts | None. The profile (name, class, board, language) and the chats are stored **only in the browser** (localStorage) |
| Live URL | https://mitra-ai-teacher.vercel.app |
| Hosting | Vercel, project `mitra-ai-teacher`, functions region **bom1** (Mumbai) |
| Repositories | `MitGhevariya/mitra-ai-teacher` (this web app, active). `mitra-desktop` is a separate desktop wrapper and is **paused**; it is not covered here |

### What a student sees

1. **First visit:** a setup card asks for name, class (1–12), board and language. It is saved on the device only.
2. **Home screen:** a hero, quick-action tiles (Scan, Live book, Upload, 3D library, subject tiles) and a big mic button. Since v15, tiles only *open* the chat with a hint. They wait for the student's own question and never auto-send.
3. **Chat (lesson) view:** messages on the left or bottom, the visual panel with the avatar on the right or top. A mic button and a text box.
4. **History:** up to 12 earlier chats. **Each visit starts a new, empty chat** (like ChatGPT); the previous chat moves to History.

---

## 2. Tech stack

The versions below are the installed versions in `package-lock.json` (v15).

| Layer | Package / tool | Version | Why it is used |
|---|---|---|---|
| Framework | **next** | 16.4.5 | App Router, API routes (serverless functions on Vercel), Turbopack build, static prerender of `/` |
| UI | **react / react-dom** | 19.3.1 | Client UI; the whole app is one client page |
| AI SDK | **@google/genai** | 1.52.0 | Calls the Gemini text, vision, transcription and TTS models from API routes |
| Markdown | **react-markdown** | 10.1.0 | Renders the teacher's Markdown answer |
| Markdown | **remark-gfm** | 4.0.1 | Tables, lists, strikethrough |
| Maths | **remark-math** | 6.0.0 | Parses `$…$` and `$$…$$` |
| Maths | **rehype-katex** | 7.0.1 | Turns maths into KaTeX HTML |
| Maths | **katex** | 0.16.47 | CSS and fonts. **Pinned to the version rehype-katex uses** (a mismatch broke maths before v14) |
| Voice | **msedge-tts** | 2.1.1 | Microsoft Edge "Read aloud" neural voices (unofficial, free) with word timings |
| Icons | **lucide-react** | 0.468.0 | Icons |
| Lang | **typescript** | 5.9.3 | Types (dev) |
| Test | **playwright** | 1.65.0 | Headless Chromium end-to-end tests (dev) |
| Test | **tsx** | 4.23.15 | Runs `tests/api-test.ts` (dev) |
| Runtime | **Node.js** | ≥ 22 (`engines`) | Vercel Node runtime for API routes |

**Loaded from a CDN at runtime (not npm):**

| Library | Version | Where | Why |
|---|---|---|---|
| three.js (+ OrbitControls, CSS2DRenderer, RoomEnvironment, GLTFLoader, MeshoptDecoder) | 0.170.0 | `public/scene.html` importmap (jsdelivr) | The 3D viewer for `.glb` models and the visual panel |
| KaTeX | 0.16.11 | lazily by `public/tpl.js` (jsdelivr) | Maths inside the templates |
| Google Fonts: Noto Sans Gujarati, Noto Sans Devanagari, Manrope | – | `public/scene.html` | Indic labels inside the 3D/board iframe |
| Inter | – | `next/font` in `app/layout.tsx` | Main UI font. Gujarati and Devanagari use **system fonts** in the main page (v15: dropped 230 KB of webfonts to start faster) |

**npm scripts:** `dev` (next dev), `build` (next build), `start` (next start), `test` (`tsx tests/api-test.ts`; that file is currently missing).

---

## 3. Folder and file map

```
mitra-ai-teacher/
├── app/
│   ├── layout.tsx            Root layout: Inter font, KaTeX CSS, inline boot script
│   ├── page.tsx              THE app: one large client component (setup, home, chat, visuals, voice, history)
│   ├── globals.css           All styles (cream theme, responsive layout)
│   ├── credits/page.tsx      Licence credits for the 3D models (CC0)
│   └── api/
│       ├── answer/route.ts       Streams the teacher's text answer (Gemini)
│       ├── tts/route.ts          Text → speech (Edge TTS, then Gemini TTS fallback)
│       ├── live-token/route.ts   Mints a one-use ephemeral token for Gemini Live
│       ├── transcribe/route.ts   Audio → text (classic voice mode)
│       ├── read/route.ts         Reads a photographed page (OCR + question + regions)
│       ├── visual/route.ts       Picks a subject template (history/maths/chem/civics/language)
│       ├── diagram/route.ts      Generates a safe SVG diagram
│       ├── draw/route.ts         Whiteboard drawing spec (built-ins or Gemini)
│       ├── adapt/route.ts        Classifies confusion (server version; client uses heuristic)
│       ├── scene/route.ts        Legacy primitive 3D scene generator (unused by the client)
│       └── version/route.ts      GET: current build id (stale-tab detection)
├── components/
│   ├── Avatar.tsx            2D layered canvas teacher (head, mouth visemes, blink, hands)
│   └── Md.tsx                Markdown + KaTeX renderer (lazy loaded)
├── lib/
│   ├── teacher.ts            Profile type, languages, model names, system prompts, key loader
│   ├── secret.ts             Decodes the encoded Gemini key env var
│   ├── depth.ts              Answer depth plan (deep vs short, 3D part markers)
│   ├── topics.ts             Topic regexes → 3D model, NOT_REALISTIC list, language code
│   ├── parts.ts              Part keys of each 3D model (for [[part:key]] pointing)
│   ├── adapt.ts              Confusion heuristics, follow-up detection, escalation ladder, hints
│   ├── speech.ts             Speech text cleaning, sentence streaming, segment audio player
│   ├── viseme.ts             Mouth shapes from text and word timings
│   ├── live.ts               LiveTeacher: Gemini Live WebSocket client, mic, VAD, playback
│   ├── cache.ts              Server in-memory LRU cache + gen() helper
│   ├── quota.ts              Quota error detection and per-model cooldown
│   ├── script.ts             fixScript(): repairs wrong-script letters in answers
│   ├── drawings.ts           Built-in boards: onion cell, leaf (photosynthesis), water cycle
│   ├── i18n.ts               UI strings in gu/hi/en + uiLang()
│   ├── credits.ts            3D model credits data
│   └── types.ts              ChatMessage, SavedSession
├── public/
│   ├── scene.html            The visual panel iframe (three.js + board + templates)
│   ├── library.js            LIB: 3D model catalogue (file, parts, titles, label positions)
│   ├── draw.js               Progressive whiteboard renderer (stroke animation, label collision)
│   ├── tpl.js                Subject templates renderer (history, math, chemistry, civics, language, card)
│   ├── m/*.glb               25 compressed 3D models (meshopt + WebP textures)
│   ├── avatar2/              Current avatar layers (head, m_A…m_X mouths, hands, blink, plate, rig.json)
│   ├── avatar/               Old avatar images (unused since avatar2)
│   └── ui/hero.webp          Home hero image
├── tests/                    only api-report.json and transcribe-report.json are committed (the *.mjs/*.ts test scripts are git-ignored / local)
├── docs/ADMIN-GUIDE.md       This file
├── next.config.ts            Build id, headers, caching rules
├── README.md, AGENTS.md      Readme; Next.js agent rules (auto-generated by next dev)
├── tsconfig.json, next-env.d.ts
└── (no vercel.json)          Region bom1 is set in the Vercel project settings
```

The local working copy also contains many old ad-hoc audit scripts in the root (`all.mjs`, `audit9*.mjs`, `live6/7.mjs`, `prod4.mjs`, `test10.mjs`, …). `.gitignore` ignores `*.mjs`, so they are **not** in the repository.

### Key files in more detail

| File | What to know |
|---|---|
| `app/layout.tsx` | An **inline `<head>` script** runs before React. If `mitra-profile` exists it adds `html.has-prof`, so returning users see a loading cover rather than the setup card. It also captures typing into the setup card before hydration (`window.__mb`) and adds a `booting` class if the form is submitted early. Together these make login feel instant. |
| `app/page.tsx` | One large client component. Main functions: `ask` (entry for every question), `answer` (streams `/api/answer`), `draw` (visual fallback chain), `startPlayer`/`fetchAudio` (TTS), `ensureLive`/`toggleMic` (Live voice), `classicVoiceTurn` (record → transcribe), `pick`/`readImage`/`applyRegion` (upload/scan), `startBook`/`stopBook` (Live book), `shareScreen`/`cropSelection` (screen snip), `newChat`/`openSession` (History), `resetVisual`, `stopAll`, `save` (profile), `vagueAsk`, `tplOk`, `unstick`, `liveVisual`. |
| `next.config.ts` | `BUILD = VERCEL_DEPLOYMENT_ID \|\| VERCEL_GIT_COMMIT_SHA \|\| Date.now()`, exposed as `NEXT_PUBLIC_BUILD`. `poweredByHeader:false`. Headers: `/` gets `no-cache, no-store, must-revalidate`; `library.js`, `tpl.js` and `draw.js` get CORS `*`; `/m/*` gets CORS plus `Cache-Control: public, max-age=604800` (7 days). |
| `components/Avatar.tsx` | Canvas 432×576 that draws `/avatar2/*.webp` layers using `rig.json`: body plate, head on a neck pivot (nods on each new sentence = `beatKey`), mouth patch chosen from visemes X/A/E/I/O/U/M with a small crossfade, random blinks, and a hand that points toward the visual when the speech mentions a 3D part (`pointKey`). |

---

## 4. Architecture

```mermaid
flowchart LR
  subgraph Browser["Student's browser"]
    UI["app/page.tsx<br/>React client"]
    AV["Avatar.tsx<br/>canvas lip-sync"]
    IF["scene.html iframe<br/>three.js, draw.js, tpl.js"]
    LS[("localStorage<br/>profile, chats, visual cache")]
    LT["lib/live.ts<br/>LiveTeacher WebSocket"]
  end
  subgraph Vercel["Vercel (bom1)"]
    ST["Static: /, /m/*.glb,<br/>scene.html, avatar"]
    API["API routes<br/>answer, tts, read, visual,<br/>diagram, draw, transcribe,<br/>live-token, version"]
    LRU[("In-memory LRU<br/>per warm instance")]
  end
  subgraph Google["Google Gemini API"]
    GT["Text/vision models<br/>gemini-3.5-flash, -lite, *-latest"]
    GTTS["gemini-2.5-flash-preview-tts"]
    GTR["gemini-3.5-transcribe"]
    GL["Gemini Live<br/>models/gemini-3.8-live"]
  end
  EDGE["Microsoft Edge TTS<br/>(unofficial)"]
  UI <--> LS
  UI -- postMessage --> IF
  IF -- events --> UI
  UI --> AV
  UI -- fetch --> API
  UI -- GET --> ST
  IF -- GET glb --> ST
  API <--> LRU
  API --> GT
  API --> GTTS
  API --> GTR
  API --> EDGE
  API -- ephemeral token --> GL
  LT <-- "WebSocket audio/text" --> GL
  UI --> LT
```

**Key design points**

- **No database, no accounts.** All per-user state lives in the browser. The server is stateless apart from a best-effort in-memory cache.
- **The API key never reaches the browser.** Typed questions go through API routes. Live voice uses a **one-use ephemeral token** minted by `/api/live-token`.
- **The visual panel is an iframe** (`public/scene.html`). The page controls it with `postMessage`. This keeps three.js out of the React bundle and lets heavy 3D load lazily.
- **Every Gemini call has a model fallback plan and timeouts.** A model that returns a quota error is put on a 90-second cooldown (`lib/quota.ts`).

---

## 5. Flows

### 5.1 Login / profile setup

```mermaid
sequenceDiagram
  participant B as Browser
  participant H as Inline head script (layout.tsx)
  participant P as page.tsx
  participant LS as localStorage
  B->>H: load / (prerendered HTML from CDN)
  H->>LS: read mitra-profile
  alt profile exists
    H->>B: add html.has-prof (show loading cover, hide setup)
  else new user
    H->>B: setup card visible, capture early typing into window.__mb
  end
  B->>P: React hydrates
  P->>LS: load profile, move mitra-current into mitra-sessions (History)
  P->>P: start a NEW empty chat, visual panel empty (resetVisual)
  Note over P: New user fills name/class/board/language and taps Start
  P->>LS: save mitra-profile (save())
  P->>B: Home screen
```

- Fields: `name`, `grade` ("1"–"12"), `board` (GSEB / CBSE / ICSE / Other), `language` (Gujarati / Hindi / English / Match my speech).
- Changing the language in Settings closes any open Live session, so the next one starts with the new language.

### 5.2 A typed question (the main pipeline)

```mermaid
sequenceDiagram
  participant S as Student
  participant P as page.tsx
  participant A as /api/answer
  participant G as Gemini
  participant SP as Speech player
  participant T as /api/tts
  participant AV as Avatar
  participant V as Visual chain
  S->>P: types question
  P->>P: isFollowUp? heuristicAdapt? (topic tracking)
  par visual
    P->>V: draw({q}) unless vague or follow-up
  and answer
    P->>A: POST profile, messages, topic, hint
    A->>G: stream (plan + timeouts)
    G-->>A: tokens
    A-->>P: text/plain stream (x-model header)
  end
  P->>P: render Markdown + KaTeX as it streams
  P->>SP: feed text, split sentences
  loop each sentence (prefetch 2 ahead)
    SP->>T: POST {text, profile}
    T-->>SP: {audio, words, mimeType, engine}
    SP->>AV: visemes (word timings / level)
    SP->>V: part marker → focus, else caption
  end
```

**Steps in detail**

1. `ask(text)`: trims the text and cancels any previous answer, speech or Live turn. If the student came from a Home tile, the tile's intent is prefixed (e.g. "Maths: …").
2. **Topic tracking.** `isFollowUp(text, topic)` decides whether this is a re-ask about the current topic (see 5.3). If it is not a follow-up, the topic is reset to this question.
3. **Adaptation.** `heuristicAdapt(text)` returns a kind (`draw`, `confused`, `example`, `numeric`, `reallife`, `simpler`, `steps`, `none`). On a follow-up, or a "draw"/"confused" message, `nextMode()` climbs the ladder (see 5.4) and `adaptHint()` adds a language-specific instruction to the prompt.
4. **Visual.** The visual chain starts at the same time as the answer (5.5). For a vague short message ("tell me more") the visual is deferred until the answer exists, so it is chosen from the answer, not guessed from the words.
5. **Answer.** `POST /api/answer` streams plain text. The client aborts after 118 s. While it streams, the text is rendered with `Md` (react-markdown + remark-math + rehype-katex; chemical formulas are set upright by `chemUpright`).
6. **Speech.** `SegStream` cuts the stream into speakable segments; the first segment is kept short so the voice starts quickly. `SegmentPlayer` fetches TTS for up to 2 segments ahead, plays them in order and measures the audio level with an `AnalyserNode`.
7. **Lip-sync.** If Edge TTS returned word boundaries, `cuesFromWords` builds timed visemes. Otherwise `cuesFromText` estimates them, and `visFromLevel` uses loudness. The avatar shows mouth shapes X/A/E/I/O/U/M.
8. **3D pointing.** For deep answers on a 3D model, the answer contains `[[part:key]]` markers (from `lib/depth.ts`). They are stripped from the spoken and written text and sent to the iframe as `{type:"focus", part}`. The camera flies to that part and the avatar's hand points.
9. **Fallbacks.** If TTS fails, the browser's `speechSynthesis` is used; failing that, a "reading time" timer keeps the avatar moving without sound. A watchdog clears a stuck "speaking" state after 1.5 s of silence.

### 5.3 Follow-up detection and topic tracking

```mermaid
flowchart TD
  Q["New message"] --> F{"isFollowUp(text, currentTopic)?"}
  F -- "≤ 8 tokens, all MORE/FILLER words<br/>e.g. 'vadhu deep ma samjavo', 'aur detail me'" --> Y["Follow-up"]
  F -- "one subject word left that belongs<br/>to the current topic" --> Y
  F -- "new subject words" --> N["New topic"]
  N --> R["topicText = message; adaptTopic = topicKey();<br/>reset used modes and attempts"]
  R --> D["draw({q: message})"]
  Y --> K{"adapt kind?"}
  K -- none --> KV["keep the current visual;<br/>redraw from the topic only if the panel is empty"]
  K -- "draw/confused/…" --> L["ladder step (5.4)"]
```

- `MORE` (v15) matches "more / deeper / detail / again / continue / ok…" in English, Gujarati, Hindi **and romanized Gujarati/Hindi** (`vadhu`, `samjavo`, `nathi`, `samajh`, `aur`, …).
- `FILLER` removes request-only words ("please", "explain", "draw", "mane", "mujhe", "nahi", …); what is left is treated as the subject.
- The client visual cache is keyed by **question + topic** (v15), so the same "explain more" under two different topics no longer reuses the wrong visual.
- Reopening a chat from History restores its **saved visual** and its topic (not the first question).

### 5.4 Confusion detection and the escalation ladder

```mermaid
flowchart LR
  C["Student: 'samajh nahi aaya' / 'I don't understand'"] --> H["heuristicAdapt → confused"]
  H --> N1{"used modes for this topic"}
  N1 -- none --> D1["1. drawing<br/>whiteboard is drawn step by step"]
  N1 -- drawing --> D2["2. analogy (story)<br/>everyday Indian example + story board"]
  N1 -- "drawing, analogy" --> D3["3. numeric<br/>worked example with numbers"]
  N1 -- "pythagoras only" --> D4["4. interactive<br/>slider triangle"]
  N1 -- "all used" --> DG["diagnostic: ask ONE question<br/>to find what is unclear"]
```

- The ladder never repeats a representation for the same topic. It resets when the topic changes.
- Direct requests jump to the right rung: "draw it" → drawing, "real-life example" → analogy, "with numbers/example" → numeric, "simpler" → story, "step by step" → drawing.
- `adaptHint(mode, lang)` adds an instruction in the student's language to the system prompt. For example, the Gujarati drawing hint begins: «વિદ્યાર્થીએ ચિત્ર માંગ્યું છે અથવા સમજાયું નથી…».
- `/api/adapt` (a Gemini classifier plus the heuristic) exists, but **the client uses only the local `heuristicAdapt`**. It is instant and free.

### 5.5 The visual fallback chain (`draw()` in page.tsx)

```mermaid
flowchart TD
  S["draw({q, mode?})<br/>drawSeq++ cancels older draws"] --> M{"adaptive mode?"}
  M -- interactive --> I["interactive Pythagoras (iframe)"]
  M -- "drawing/story/numeric" --> B1["/api/draw board"]
  M -- no --> T{"matchTopic(q) → curated 3D model?<br/>(and no image)"}
  T -- yes --> M3["post {type:model} → GLB from /m/"]
  T -- no --> BB{"built-in board topic?<br/>onion-cell / photosynthesis / water-cycle"}
  BB -- yes --> BI["/api/draw builtin (instant, no Gemini)"]
  BB -- no --> VC{"mitra-vc cache hit?"}
  VC -- yes --> SHOW["show cached spec"]
  VC -- no --> VS["/api/visual (subject classifier)"]
  VS -- "biology/physics + a 3D match" --> M3
  VS -- "valid template (tplOk)" --> TPL["post {type:tpl}"]
  VS -- "diagram / failed" --> DG["/api/diagram SVG"]
  DG -- ok --> SVG["post {type:svg}"]
  DG -- failed --> B2["/api/draw drawing board"]
  B2 -- failed --> CARD["simple title card"]
  M3 -- "model-failed (glb 404 / WebGL)" --> VS
```

- A regex `DIAGRAM_LIKELY` (process, cycle, structure, equation, war, poem, grammar… in three scripts) helps decide between a template and a diagram.
- `NOT_REALISTIC` topics (volcano, battery, pulley, lever, plant, motor, solar) are **never** shown as 3D, because the available models looked wrong. They get 2D boards or diagrams.

### 5.6 The `/api/draw` whiteboard

```mermaid
sequenceDiagram
  participant P as page.tsx
  participant D as /api/draw
  participant G as Gemini
  participant IF as scene.html + draw.js
  P->>D: {profile, question, topic, mode, teacher, pageText, image}
  alt built-in topic (pythagoras, lever, refraction, onion-cell, leaf, water-cycle)
    D-->>P: hand-made spec (instant)
  else
    D->>G: JSON spec request (plan: 3.5-flash 26s → 3.5-flash-lite 32s → flash-lite-latest 24s → 3.5-flash 26s, budget 84s)
    G-->>D: steps[] of primitives
    D->>D: normPrim / validPrim / okSpec, quota cooldown
    D-->>P: {title, steps[{label, say, prims[]}]}
  end
  P->>IF: postMessage {type:"draw", spec}
  IF->>IF: animate strokes step by step, place labels, avoid collisions
  IF-->>P: draw-ready
```

Primitives: `line, polyline, polygon, circle, ellipse, arc, arrow, label, angle, square-on-side, rect, path, dot` on a fixed coordinate canvas.

### 5.7 Live voice (Gemini Live)

```mermaid
sequenceDiagram
  participant S as Student (mic)
  participant P as page.tsx
  participant LT as lib/live.ts LiveTeacher
  participant K as /api/live-token
  participant GL as Gemini Live (WebSocket)
  S->>P: tap mic (mode "live" is the default)
  P->>LT: ensureLive()
  LT->>K: POST {profile}
  K->>K: auth_tokens: uses 1, expire +30 min, new session +90 s
  K-->>LT: {token, model: models/gemini-3.8-live}
  LT->>GL: open BidiGenerateContentConstrained?access_token=…
  LT->>GL: setup: AUDIO, voice Kore, livePrompt,<br/>input+output transcription, manual VAD,<br/>session resumption, sliding-window compression
  loop speaking
    S->>LT: 16 kHz PCM frames (ScriptProcessor)
    LT->>LT: RMS > 0.02 (0.06 while teacher talks) for 2 frames → activityStart (+4 pre-roll chunks)
    LT->>GL: realtimeInput audio
    LT->>LT: 1300 ms silence → activityEnd
    GL-->>LT: 24 kHz audio + transcripts
    LT->>P: onTranscript(student/teacher, text, final)
    P->>P: append messages, liveVisual(), caption "say"
  end
  S->>LT: speaks over the teacher → interrupt: mute + flush playback
```

- **Manual VAD**: Gemini's automatic activity detection is disabled. The client decides when the student starts and stops speaking. This avoids the teacher's own voice being heard as the student. The threshold is higher while the teacher is talking.
- **Push-to-talk / auto-stop:** the mic stops itself after 8 s without speech, unless `continuous` is set (Live book).
- **Interruption:** when the student speaks while the teacher is talking, playback is muted and the queue flushed (`interrupt()` / `flushTeacher`).
- **Transcript fixing:** `joinChunk` and `fixGlued` repair words split or glued across transcript chunks. For a Gujarati profile, `toGujarati()` converts Devanagari letters that the recogniser outputs into Gujarati.
- **Fallback:** if Live fails (no token, WebSocket error), the app switches to **classic** voice mode: `MediaRecorder` → `/api/transcribe` → the normal typed pipeline (max 90 s recording). A denied mic shows a "mic permission" message.
- Typed questions always use the classic pipeline, even in Live mode. A spoken question in Live mode is sent with `sendText`/`sendImage` plus the adapt hint.

### 5.8 Scan page, Live book, Upload, screen snip

```mermaid
flowchart TD
  U["Upload photo (≤10 MB)"] --> AR["applyRegion(data)"]
  SC["Scan (mobile: camera input)"] --> AR
  SS["Desktop: getDisplayMedia → drag a box → cropSelection() (≤1600 px JPEG)"] --> AR
  AR --> RI["readImage(): show page in iframe"]
  RI --> RD["/api/read → {text, question, regions[]}"]
  RD --> RG["post {type:regions}: tap a region to ask about it"]
  RD --> TP["pageText + topic set from the page"]
  AR --> ASK["question with image → /api/answer (vision)"]
  LB["Live book (camera or screen)"] --> LV["Live session, continuous mic"]
  LV --> FR["JPEG frames sent periodically (sendFrame)"]
  FR --> GL["Gemini Live sees the page while you talk"]
```

- PDFs are not read directly. The UI asks the student to upload a photo of the page instead.
- Regions use boxes in 0–1000 coordinates (`ymin, xmin, ymax, xmax`).

### 5.9 History, new chat per visit, fresh-on-return

```mermaid
flowchart TD
  O["Page load"] --> MC["mitra-current from the last visit"]
  MC -- "has messages" --> MS["merge into mitra-sessions (max 12, newest first)"]
  MS --> NEW["start a NEW empty chat, empty visual"]
  RET["Return to tab: bfcache pageshow OR hidden > 3 min"] --> V["/api/version check"]
  V -- "build changed" --> RL["location.reload()"]
  V -- same --> NEW2["save the current chat to History, open a fresh chat"]
  H["Open from History"] --> OS["openSession(): restore messages, topic and saved visual"]
  NC["New chat button"] --> NCH["newChat(): cancel the in-flight answer, archive, reset"]
```

### 5.10 Version check and reload

- `NEXT_PUBLIC_BUILD` is baked in at build time (deployment id). `GET /api/version` returns the **server's** current build id (`no-store`).
- The client checks on tab return and every 30 minutes while idle. If the ids differ, the tab reloads, so students never keep running an old bundle against new APIs.
- `/` is served `no-cache`. On Vercel it is a prerendered page, invalidated on each deployment.

### 5.11 Caching

| Layer | Where | Key | Size / TTL | What |
|---|---|---|---|---|
| Browser visual cache | `localStorage["mitra-vc"]` | `v\|lang\|grade\|question\|topic` | 40 entries, 7 days | `/api/visual` and `/api/diagram` results |
| Server LRU | `lib/cache.ts` (per warm function instance) | `vis\|…`, `dg\|…` (lang, grade, question, topic) | 300 entries, 6 h | visual and diagram results. Skipped when there is an image or teacher text longer than 20 characters |
| Static GLB | CDN | URL | `max-age=604800` (7 days) | 3D models |
| Page | CDN | `/` | revalidated per deployment | prerendered shell |

The server LRU is best-effort: Vercel may start new instances at any time.

### 5.12 Quota cooldown and model fallback

```mermaid
flowchart LR
  R["request"] --> M1{"model 1 cooling?"}
  M1 -- no --> C1["call with timeout"]
  C1 -- ok --> OUT["stream / JSON"]
  C1 -- "429 / RESOURCE_EXHAUSTED" --> CD["coolDown(model, 90 s)"] --> M2
  C1 -- "timeout / 5xx" --> M2{"next model in plan"}
  M1 -- yes --> M2
  M2 --> C2["…"] --> FAIL["all failed → 503 {error:'busy'} / 502"]
```

- `isQuota(err)` recognises 429 / quota / RESOURCE_EXHAUSTED messages.
- `gen()` in `lib/cache.ts` retries **without** the thinking config if a model rejects it with a 400.
- The client shows a friendly "busy, try again" message with a retry button.

### 5.13 Language detection and the "no spoken symbols" rule

- **UI language:** `uiLang(language, sample)`. Gujarati script or a Gujarati profile → `gu`; Devanagari or Hindi → `hi`; English → `en`; for "Match my speech" it uses the text sample, then `navigator.language`.
- **Answer language:** the prompt forces **one language per answer**: the profile language, or (in Match mode) the language of the question. Only gu/hi/en are allowed.
- **Script repair:** `fixScript()` maps stray Bengali letters (a known model quirk) into the lesson's script.
- **TTS voice:** `langCode()` → `gu-IN-DhwaniNeural`, `hi-IN-SwaraNeural` or `en-IN-NeerjaNeural`.
- **No spoken symbols:** `speechText()` (lib/speech.ts) turns what is written into what should be said:
  - Markdown, `[[part:…]]` markers, LaTeX and emoji are removed;
  - maths: `x² → "x squared" / "x નો વર્ગ" / "x का वर्ग"`, `= → equals / બરાબર / बराबर`, `+ − × ÷ √ π ≤ ≥ °`;
  - chemistry: `H₂O → "H two O"` (letters spoken in the target script: એચ ટૂ ઓ / एच टू ओ);
  - capped at 4,500 characters.
- The Live prompt adds the same rule: speak maths in words, never read symbols or markdown aloud.

---

## 6. API reference

All routes are in `app/api/*/route.ts`, use `runtime = "nodejs"`, and accept **POST JSON** unless noted. `profile` is always `{name, grade, board, language}`.

| Route | Max duration | Request | Response | Models / service | Timeouts & plan | Cache | Errors |
|---|---|---|---|---|---|---|---|
| **POST /api/answer** | 120 s | `{profile, messages[{role,text}], image?{data,mimeType}, topic?, adaptHint?, adaptMode?, context?}` (last 12 messages used) | `text/plain` stream; header `x-model` | gemini-3.5-flash (20 s) → gemini-3.5-flash-lite (15 s) → gemini-3.5-flash (25 s) → gemini-flash-lite-latest (15 s) → gemini-flash-latest (25 s); thinking LOW on 3.5/3.8 | first-token timeout per model; total budget 100 s | none | 503 `{error:"busy"}` |
| **POST /api/tts** | 60 s | `{text, profile, lang?}` | `{audio: base64, words: [{t,d,w}], mimeType, engine}` | Edge TTS (MP3 24 kHz, word boundaries) → `gemini-2.5-flash-preview-tts` voice Kore (PCM 24 kHz; the client wraps it as WAV) | Edge: 12 s × 2 tries; Gemini: 20 s | none | 503 voice unavailable |
| **POST /api/live-token** | default | `{profile}` | `{token, model:"models/gemini-3.8-live", expiresAt}` | `v1beta/auth_tokens` | uses 1; expires +30 min; new session within 90 s | none | 503 |
| **POST /api/transcribe** | 60 s | `{audio: base64, mimeType}` | `{text}` | gemini-3.5-transcribe | – | none | 422 empty, 503 |
| **POST /api/read** | 40 s | `{image:{data,mimeType}}` | `{text, question, regions[{label, box:[ymin,xmin,ymax,xmax] 0–1000}]}` | 3.5-flash-lite → flash-lite-latest → flash-latest | 20 s each | none | 502/503 |
| **POST /api/visual** | 30 s | `{profile, question, teacher?, image?, topic?}` | `{subject, template, title, …template fields}` | 3.5-flash-lite → flash-lite-latest → 3.5-flash, minimal thinking | ~9 s each | LRU `vis\|…` | 502 |
| **POST /api/diagram** | 45 s | `{profile, question, teacher?, topic?}` | `{title, svg (800×520, groups p1..), steps[]}` | 3.5-flash-lite → flash-lite-latest → flash-latest | 13 s each | LRU `dg\|…` | 502 |
| **POST /api/draw** | 90 s | `{profile, question, topic, mode: drawing/story/numeric, teacher?, pageText?, image?}` | `{title, steps[{label, say, prims[]}], builtin?}` | built-ins, else 3.5-flash 26 s → 3.5-flash-lite 32 s → flash-lite-latest 24 s → 3.5-flash 26 s | budget 84 s | none | 502 |
| **POST /api/adapt** | 15 s | `{text, history}` | `{kind}` | gemini-3.5-flash-lite JSON schema + heuristic | 6 s | none | falls back to the heuristic. **Not called by the client** |
| **POST /api/scene** | 30 s | `{question, profile}` | primitive 3D scene spec, or a curated model | 3.5-flash-lite → flash-lite-latest | 12 s | none | **Legacy, unused** |
| **GET /api/version** | – | – | `{v: NEXT_PUBLIC_BUILD}` | – | – | `no-store` | – |

**Safety in `/api/diagram`:** `clean()` strips `<script>`, `<foreignObject>`, `on*=` handlers, external `href`s and iframes before the SVG is shown.

---

## 7. External services, models, costs and quota

| Service | Used for | Notes |
|---|---|---|
| **Google Gemini API** (AI Studio key) | answers, vision, visual/diagram/draw specs, transcription, fallback TTS | SDK `@google/genai`. Model names are in `lib/teacher.ts` and in each route's plan |
| **Gemini Live** (`models/gemini-3.8-live`) | real-time voice conversation, Live book | browser WebSocket using an ephemeral token |
| **Microsoft Edge TTS** via `msedge-tts` | main voice (natural Indian voices, word timings) | **Unofficial and free.** It could stop working or be blocked at any time. The Gemini TTS fallback is built in |
| **Vercel** | hosting, CDN, serverless functions (bom1) | Hobby plan is non-commercial; use **Pro ($20/month)** for commercial use |
| **jsdelivr / Google Fonts** | three.js, KaTeX (templates), fonts in the iframe | public CDNs |
| **Grab3D (CC0)** | source of the 25 3D models | see `/credits` |

**Model names in use (v15):** `gemini-3.5-flash`, `gemini-3.5-flash-lite`, `gemini-flash-latest`, `gemini-flash-lite-latest`, `gemini-3.5-transcribe`, `gemini-2.5-flash-preview-tts`, `models/gemini-3.8-live`.

### Cost estimates (rough, NOT measured bills)

| Item | Estimate |
|---|---|
| Typed question (answer + visual + TTS fallback share) | **≈ $0.015 per question** |
| Live voice | **≈ $0.025 per minute** |
| Vercel Pro | **$20 per month** (plus usage over the included limits) |
| Edge TTS | $0 (unofficial) |

Check current prices on the Google AI pricing page and in the Google Cloud billing console before you budget.

### Quota

- On the **free tier** the main model allows only about **20 requests per day**. That is enough for testing, not for students. Under load you will see 429 errors → cooldown → fallback models → "busy".
- **For launch, use a paid (billing-enabled) Gemini key.**

---

## 8. Environment variables

Names only, never values.

| Name | Where set | Purpose |
|---|---|---|
| `GEMINI_API_KEY_ENCODED` | Vercel (Development, Preview, Production) | **Preferred.** The Gemini API key in obfuscated form (base64 + XOR), decoded at runtime by `lib/secret.ts` (`decodeGeminiSecret`). Keeps the raw key out of logs and screenshots. This is obfuscation, not encryption |
| `GEMINI_TEST_KEY_ENCODED` | Vercel (**Preview only**, Sensitive) | v22. A **separate free Gemini key for testing**, same encoding as `GEMINI_API_KEY_ENCODED`. `lib/secret.ts` uses it on preview deployments, so tests never spend the production quota. It is **ignored on production** (`VERCEL_ENV=production`) even if it is set there by mistake. |
| `GEMINI_API_KEY` | Vercel (**two entries**: one Production-only, one for all environments) | Plain key fallback, used by `geminiKey()` if the encoded one is missing. A value starting with `enc_` is also treated as encoded |
| `VERCEL_DEPLOYMENT_ID`, `VERCEL_GIT_COMMIT_SHA` | set automatically by Vercel | Build id source |
| `NEXT_PUBLIC_BUILD` | generated in `next.config.ts` | Build id baked into the client, compared with `/api/version` |

> **Cleanup to do:** `GEMINI_API_KEY` exists **twice** in Vercel (Production and All Environments). Keep one source of truth: ideally only `GEMINI_API_KEY_ENCODED`, or one `GEMINI_API_KEY`. Delete the duplicate so a key rotation cannot leave an old key active in one environment.

Local development: create `.env.local` with one of the variables above. **Never commit `.env*` files** (they are git-ignored).

---

## 9. Prompts and built-in content

### 9.1 System instruction (`teacherPrompt` in lib/teacher.ts), summarised

- **Role:** Mitra, a warm, patient Indian school teacher for *{name}*, Class *{grade}*, *{board}* board.
- **Language rule:** answer only in Gujarati, Hindi or English; **one language per answer** (the profile language, or the question's language in Match mode); never mix scripts.
- **How to explain:** start with the core idea in simple words, then step by step, then a relatable Indian everyday example. Use board-appropriate terms and the depth that suits the class.
- **No questions at the end** ("Did you understand?" is not allowed); just teach.
- **Drawing / confusion rules:** when a drawing is shown, explain each part in the order it is drawn; when confused, use a new representation, not the same words.
- **Child safety:** age-appropriate content only; refuse harmful topics gently and redirect to learning.
- **Format:** Markdown with short paragraphs and lists; LaTeX `$…$` for maths; chemical formulas with subscripts.
- **Depth plan (`lib/depth.ts`):** "deep" questions (explain, why, how, process) get **400–700 words** in sections. When a 3D model is shown, the model is told the valid part keys and must mark them with `[[part:key]]`. Simple questions get a **short** answer.
- **Context:** the lesson topic, the scanned page text (`context`) and the adaptive hint are appended.

### 9.2 Live prompt (`livePrompt`)

The same teacher rules, plus spoken-output rules: no symbols, no markdown, maths and formulas in words, short natural sentences. "This / it / that" refers to the page or picture currently shown.

### 9.3 Subject-specific visual rules (`/api/visual`)

| Subject | Template | Fields |
|---|---|---|
| History / geography | `history` | `places` (map pins), `forces`, `timeline` (scrolling cards), `figures` |
| Maths | `math` | `lines` (worked steps, LaTeX), optional graph `fn` |
| Chemistry | `chemistry` | `equation`, `species` |
| Civics | `civics` | `flow` / chart |
| Language / literature | `language` | `passage`, `highlights` |
| Biology / physics | 3D model if one matches, else `diagram` | – |
| Anything else | `diagram` → `/api/diagram` | – |

### 9.4 Built-in whiteboards (no Gemini call, instant, hand-checked)

| Key | File | Content |
|---|---|---|
| `onion-cell` | `lib/drawings.ts` `onionCellDrawing` | brick-like onion peel cells: cell wall, membrane, nucleus, vacuole, cytoplasm |
| `photosynthesis` (leaf) | `lib/drawings.ts` `leafDrawing` | real leaf shape, sunlight, CO₂ in, O₂ out, water from the roots, glucose |
| `water-cycle` | `lib/drawings.ts` `waterCycleDrawing` | sun, sea, evaporation, clouds, condensation, rain, runoff |
| `pythagoras` | `app/api/draw/route.ts` `pythagorasDrawing` | right triangle with squares on each side, a² + b² = c² (+ interactive slider) |
| `lever` | `app/api/draw/route.ts` `leverDrawing` | fulcrum, effort, load |
| `refraction` | `app/api/draw/route.ts` `refractionDrawing` | ray bending through glass, normal, angles |

Labels are localised for gu/hi/en.

### 9.5 3D model list

25 GLB files in `public/m/` (CC0, compressed with gltf-transform using meshopt and WebP):

`atom, blood, brain, ceilingfan, cell, digestive, dna, ear, earth, eye, fan, generator, heart-real (heart), kidney, lungs, magnet, microscope, neuron, plantcell, skeleton, solarpanel, stomach, telescope, virus, windturbine`

- `public/library.js` (`LIB`) holds, for each key: `file`, `parts` (key → label in gu/hi/en and 3D anchor), `title`, and UV/label hints.
- `lib/topics.ts` (`TOPIC_RX`) maps about 30 topics, written in three scripts, to these keys. For example, `heart` matches "heart / cardi / blood circulation / હૃદય / हृदय".
- `lib/parts.ts` lists the valid part keys for each model, for `[[part:key]]`.
- Keys in LIB **without** a realistic model (`solar, battery, pulley, motor, plant, volcano, lever`) are in `NOT_REALISTIC` and never load 3D.

---

## 10. The 3D scene, the whiteboard and the templates

`public/scene.html` is one iframe that hosts three renderers and speaks a small `postMessage` protocol.

**Page → iframe** (`{type, …}`)

| type | Meaning |
|---|---|
| `model` | load GLB `key` from LIB (OrbitControls, RoomEnvironment light, CSS2D labels with declutter) |
| `svg` | show a sanitized SVG diagram, reveal groups p1, p2… step by step |
| `tpl` | render a subject template with `tpl.js` |
| `draw` | animate a whiteboard spec with `draw.js` |
| `image` | show a scanned/uploaded page |
| `regions` | overlay tappable regions on the page image |
| `loading` | show a loading state |
| `clear` / `reset` | empty the panel / reset the camera |
| `say` | caption text (the current spoken sentence) |
| `focus` | fly to and highlight a 3D part |
| `interactive` | start the interactive Pythagoras widget |
| `play` / `pause` | control animation |

**Iframe → page:** `scene-ready`, `model-ready`, `model-failed`, `focused`, `draw-ready`, `tpl-ready`, `interactive-ready`.

- **draw.js** draws strokes progressively, places labels with leader lines and nudges them to avoid collisions (fixed in v15).
- **tpl.js** has the renderers `history`, `math`, `chemistry`, `civics`, `language` and `card`, and lazily loads KaTeX 0.16.11.
- `drawSeq` (in page.tsx) is incremented on every new visual. Late results from an older request are dropped.

---

## 11. Client storage (browser)

| Key | Holds |
|---|---|
| `mitra-profile` | `{name, grade, board, language}` |
| `mitra-sessions` | up to **12** `SavedSession {id, title, at, messages[], visual}` (History) |
| `mitra-current` | the chat in progress: `messages` (last 60), `topic`, `visual`. Moved into History on the next visit |
| `mitra-vc` | visual cache `{key: {t, v}}`, key `v\|lang\|grade\|question\|topic`, max 40 entries, 7-day expiry |

sessionStorage, cookies and IndexedDB are not used. Clearing site data resets the user completely.

---

## 12. Development workflow

### 12.1 Run locally

```bash
git clone https://github.com/MitGhevariya/mitra-ai-teacher.git
cd mitra-ai-teacher
npm ci                      # Node 22+
echo "GEMINI_API_KEY=<your key>" > .env.local   # never commit
npm run dev                 # http://localhost:3000
npm run build && npm start  # production build
npm test                    # tsx tests/api-test.ts (currently broken: tests/api-test.ts is missing, see 12.4)
```

Microphone and camera need **https or localhost**.

### 12.2 Deploy (Vercel)

The Vercel project is **not** connected to automatic git deploys. Deploy in one of these ways:

1. **Vercel CLI** (simplest for a human): `npx vercel --prod` from the repo (log in once with `vercel login`; link to project `mitra-ai-teacher`).
2. **Vercel API / MCP** (used by the agent so far): upload each file in `git ls-files` (base64, sha1 digest, size), then create a production deployment with that file list. Vercel builds it with `next build`.
3. (Recommended) **Connect the GitHub repo in Vercel → Settings → Git** so every push to `main` deploys automatically.

After a deploy, check: the deployment is READY, `https://mitra-ai-teacher.vercel.app/api/version` shows the new id, and a typed question works.

### 12.3 Git workflow

- One branch, `main`. Commit messages are prefixed with the version, e.g. `v15: topic-following visuals …`.
- Push with a token kept in an environment variable, never typed into files or printed. Never commit `.env*`.
- Suggested improvement: feature branches plus Vercel preview deployments for review.

### 12.4 Testing approach

- **End-to-end:** Playwright headless Chromium (swiftshader flags so WebGL works without a GPU) loads the real app. Gemini-backed routes are **stubbed** (`page.route`) with fixed answers, visuals and TTS, so tests are free and repeatable. Slow-network tests use CDP throttling (150 ms latency, 1.6 Mbps, CPU 4×). The scripts used for v13–v15 live outside the repo, in the agent workspace (`/workspace/audit2/v13…v15`, progress in `PROGRESS.md`). Copy them into `tests/e2e/` if you want them versioned.
- **Instrumentation hooks** in the page, for tests: `window.__mitraT` (timings: first token, first audio), `__mitraSync` (speech log), `__mitraPlayer`, `__mitraAdapt` (ladder state), `__avatar`.
- **API tests:** `tests/live-test.mjs` and `tests/transcribe-test.mjs` call the real APIs (they use the quota). Only the JSON reports (`api-report.json`, `transcribe-report.json`) are committed; the `.mjs` scripts exist only in the local working copy because `*.mjs` is git-ignored. `tests/api-test.ts`, which `npm test` runs, **no longer exists**, so `npm test` currently fails. Restore or replace it.
- **Manual:** real phones (Android Chrome, iOS Safari) for the mic, camera, autoplay and Indic fonts.

---

## 13. Version history

| Version | Highlights |
|---|---|
| v1–v6 | (before this repo's history) Voice-first prototype: Gemini Live voice, transcription, typed answers with TTS, a primitive 3D scene generator (`/api/scene`), first avatar |
| v7 | Layered 2D avatar, curated 3D models, subject visuals |
| v8 | Cream/warm UI redesign |
| v9 | Microphone fixes |
| v10 | Adaptive whiteboard: confusion → drawing → analogy → numeric ladder |
| v11.x | Streaming answers, sentence-by-sentence speech, Edge-first TTS with word-timed lip-sync, manual VAD for Live, quota cooldown and model fallback |
| v12.x | Real-shape built-in boards (onion cell, leaf, water cycle), Live book preview, faster diagrams, avatar mouth fixes |
| v13.x | Instant login (inline boot script), empty visual on open, new chat per visit, lazy loading |
| v14 | Fresh-on-return (bfcache / hidden > 3 min), version check + auto reload, KaTeX version fix |
| **v15** | Topic-following visuals (romanized follow-ups, cache keyed by topic, History restores the topic and visual), Home buttons no longer auto-send, timeline cards scroll (no empty parchment), 3D label declutter, board label nudge fix, system Indic fonts (≈1.8 s faster start) |
| **v18** | Five new features: homework photo solver, chapter-wise syllabus (GSEB 10 Maths and Science), exam prep (timed, original board-style questions), offline mode (PWA), last year's results with a focus plan. Each has its own switch and daily cap. |

`git log --oneline` shows the details for v7 onward.

---

## 14. Admin operations (how-to)

### Change or rotate the Gemini API key
1. Create a new key in Google AI Studio (on a billing-enabled project for production).
2. In Vercel → Project → Settings → Environment Variables, update `GEMINI_API_KEY` (or regenerate `GEMINI_API_KEY_ENCODED` with the same encoder as `lib/secret.ts`) for **all** environments. Delete the duplicate entry (see §8).
3. **Redeploy.** Environment changes take effect only on a new deployment.
4. Revoke the old key in AI Studio.

### Switch models
- Text answers: edit the `plans` array in `app/api/answer/route.ts` (model, timeout). `TEXT_MODEL`, `LIVE_MODEL` and `TTS_MODEL` are in `lib/teacher.ts`.
- Visual/diagram/draw/read: each route has its own model list at the top.
- Live voice: `LIVE_MODEL` (used by `/api/live-token` and `lib/live.ts`). The voice name `Kore` is in the setup.
- After changing, run a typed question, a Live question and a scan, then watch the logs for 404 "model not found".

### Add a 3D model
1. Get a CC0/licensed GLB. Compress it: `npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp`. Aim for under 3 MB.
2. Put it in `public/m/<key>.glb`.
3. Add an entry to `LIB` in `public/library.js` (`file`, `title` in gu/hi/en, `parts` with labels and anchors).
4. Add the part keys to `lib/parts.ts`, and a regex in `TOPIC_RX` (`lib/topics.ts`) in English, Gujarati and Hindi.
5. Add the credit to `lib/credits.ts`.
6. Test: ask "explain the <topic>", then check that the model loads, the labels make sense and the `[[part]]` focus works.

### Add a built-in whiteboard
1. Write a `xxxDrawing(lang)` function returning `{title, steps:[{label, say, prims:[…]}]}` (see `lib/drawings.ts`).
2. Register its key in `/api/draw` (builtin lookup), in `topicKey()` in `lib/adapt.ts` (regex), and in `BUILT_BOARDS` in `app/page.tsx`.
3. Test the drawing animation and label placement in all three languages.

### Add a language (e.g. Marathi)
1. `lib/teacher.ts`: add it to `LANGUAGES` and to the language rule in the prompts.
2. `lib/i18n.ts`: add a `T.mr` dictionary and detection in `uiLang`.
3. `lib/topics.ts` `langCode`, `lib/speech.ts` (`W` words, `LET` letters, `NUMW`), `lib/viseme.ts` (script → visemes), `lib/script.ts`.
4. `/api/tts`: an Edge voice (e.g. `mr-IN-AarohiNeural`). `lib/live.ts`: the `languageCodes` for transcription.
5. Built-in boards and LIB labels need translations. Fonts: the iframe loads Noto fonts; add the script's font.

### Monitoring and logs
- **Vercel → Project → Logs (Runtime):** filter by `/api/answer` and so on. Look for `busy`, 429, timeouts and `model not found`. Each answer response has an `x-model` header showing which model actually served it.
- **Vercel → Observability:** function duration and errors.
- **Google AI Studio / Cloud console:** usage per model, quota, billing.
- Suggested: add uptime monitoring on `/api/version` and an alert on 5xx rate.

---

### 14.x Feature switches, daily caps and usage (v18)

Each new feature can be switched off on its own. You do not need a code change, only an environment variable in **Vercel → Project mitra-ai-teacher → Settings → Environment Variables (Production)**, followed by a **redeploy**. Environment variables only take effect on a new deployment.

| Feature | Switch (set to `off`, `0`, `false` or `no` to turn it off) | Daily cap variable | Default cap |
|---|---|---|---|
| A. Homework photo solver | `FEATURE_SOLVER` | `CAP_SOLVER` | 300 AI calls a day |
| B. Chapter-wise syllabus | `FEATURE_SYLLABUS` | `CAP_SYLLABUS` | 60 new lessons a day (cached lessons are free) |
| C. Exam prep | `FEATURE_EXAMPREP` | `CAP_EXAMPREP` | 400 AI calls a day (question banks + marking) |
| D. Offline mode | `FEATURE_OFFLINE` | (none, no AI calls) | n/a |
| E. Last year's results | `FEATURE_RESULTS` | (none, the scan runs on the phone) | n/a |

- If a switch is missing or has any other value, the feature is **on**.
- **When a feature is off**, its menu item and Home tile disappear and its API returns `403 {"error":"feature-off"}`. Turning offline off also unregisters the service worker on the student's next visit.
- **When a cap is reached**, the API returns `429 {"error":"cap"}`. The student sees a polite "today's limit reached, try tomorrow" message with no "Try again" button. Caps reset at midnight (IST day key).
- Set a cap to a different number to change it. **`CAP_x=0` means no cap.** Lessons and question banks are generated once and cached for everyone, so a cached result never counts against the cap.
- The app reads the switches at `/api/features` (public, e.g. `{"solver":true,...}`).

**Usage and tokens.** Set `ADMIN_KEY` (a long random secret, Production only) and redeploy. Then open `https://mitra-ai-teacher.vercel.app/api/usage?key=<ADMIN_KEY>` (add `&date=YYYY-MM-DD` for another day). It shows, per feature: on/off, cap, calls today, and input/output tokens. Without `ADMIN_KEY` the endpoint always returns 403. Never share the key or paste it in chats.

**Privacy notes.** Report-card photos (feature E) are read with on-device OCR (tesseract.js) and never uploaded; only the marks the student confirms are stored, in the browser. Homework photos (feature A) are sent to Gemini to read the question and are not stored on the server.

## 15. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| "Mitra is busy" / 503 from `/api/answer` | Quota (429) on all models, or timeouts | Use a paid key; check AI Studio quota; models cool down for 90 s; check the logs for which model failed |
| 429 RESOURCE_EXHAUSTED in logs | Free-tier daily limit (~20/day on the main model) | Enable billing; reorder the plan so a lite model goes first |
| No voice, avatar mouth still moves | Edge TTS blocked/failed and Gemini TTS failed → reading-time fallback | Check `/api/tts` logs; Edge TTS is unofficial, so rely on Gemini TTS or a paid TTS |
| Voice only plays after a tap (iPhone) | Browser autoplay policy | Expected; the first interaction unlocks audio |
| Live voice does not connect | `/api/live-token` 503 (key without Live access, wrong model name) or a network that blocks WebSockets | The app falls back to classic voice; check the `LIVE_MODEL` name and the key |
| Teacher hears itself / cuts off | Echo on speakers | Manual VAD thresholds in `lib/live.ts` (0.02 / 0.06); use headphones |
| Old UI or bugs after a deploy ("stale tab") | Tab opened before the deploy | Auto reload on return/30 min via `/api/version`; or a hard refresh. Check that `/api/version` shows the new id |
| 3D model area blank / "model-failed" | `glb` 404 (missing file or a typo in LIB `file`), or WebGL unavailable | Check `/m/<key>.glb` returns 200; the chain falls back to 2D automatically |
| Wrong visual for a follow-up | Topic tracking | Check `window.__mitraAdapt` in the console; adjust the `MORE`/`FILLER` regexes in `lib/adapt.ts` |
| Maths shows raw `$x^2$` or broken symbols | KaTeX CSS/JS version mismatch | Keep `katex` pinned to rehype-katex's version (0.16.47 today) |
| Gujarati shows boxes | Missing system font on an old device | Add `@font-face` Noto Sans Gujarati back in `globals.css` (costs ~230 KB) |
| Mic "permission denied" | Browser/OS permission | Site settings → allow the microphone; needs https |
| Scan reads nothing | Blurry image, >10 MB, or `/api/read` timeout | Retake the photo; check the logs |

---

## 16. Known limitations and launch checklist

### Known limitations
- No accounts: progress cannot move between devices; clearing the browser loses the history.
- No server-side rate limiting or abuse protection; anyone with the URL uses your Gemini quota.
- Edge TTS is unofficial: possible outage, block or terms-of-use risk.
- The server cache is per instance (best-effort).
- `app/page.tsx` is a very large single component; future work should split it into modules.
- PDF upload is not supported (photos only).
- Model names (3.5 / 3.8 generation) change over time; re-check them when Google deprecates models.
- Cost numbers in this guide are estimates, not measured bills.

### Launch checklist
- [ ] **Paid Gemini API key** (billing on), budget alerts set in Google Cloud.
- [ ] **Vercel Pro** (Hobby is non-commercial).
- [ ] Remove the duplicate `GEMINI_API_KEY` env var; one key source only.
- [ ] Connect the GitHub repo to Vercel for automatic deploys, or document the CLI deploy.
- [ ] **Rate limiting** per IP/device on the API routes (e.g. Vercel Firewall rules or Upstash).
- [ ] Accounts / sign-in if progress must sync; **parental consent** and a privacy policy (minors' data, DPDP Act 2023 in India); terms of use.
- [ ] Content-safety review of answers per class; a feedback/report button.
- [ ] Replace or back up Edge TTS with an official TTS (Google Cloud TTS / Gemini TTS / Azure Speech).
- [ ] **Real-device testing:** low-end Android, iPhone Safari, laptops; slow 3G/4G; Gujarati and Hindi fonts.
- [ ] Monitoring: uptime check, error alerts, a usage dashboard.
- [ ] Restore `tests/api-test.ts` and commit the e2e scripts so `npm test` works on a fresh clone; delete the old local `*.mjs` audit scripts.
- [ ] Analytics (privacy-friendly) to measure usage.

---

## 17. Appendix

### Glossary
- **Viseme:** a mouth shape for a group of sounds (X = closed, A, E, I, O, U, M).
- **VAD:** voice activity detection, deciding when someone starts and stops speaking.
- **Ephemeral token:** a short-lived, one-use credential that lets the browser open a Live session without seeing the real API key.
- **LRU:** least-recently-used cache.
- **bfcache:** the browser's back/forward cache, which restores a page without reloading it.

### Dead or legacy code (safe to remove after checking)
- `/api/scene` (primitive 3D scene) is no longer called by the client.
- `/api/adapt` is not called by the client, which uses the local heuristic.
- `bloodFlowDrawing` in `/api/draw` is defined but not wired to a topic.
- `public/avatar/` holds old avatar images, replaced by `public/avatar2/`.
- The local working copy has many git-ignored `*.mjs` audit scripts from earlier versions.

### Not covered here
- The `mitra-desktop` repository (paused) was not inspected.
- Exact production costs and quota are account-specific; the numbers above are estimates.

## 18. Release check (required before every production release)

Every change goes out in this order, and **nothing is promoted to production unless the release check passes**:

1. Deploy the change as a **preview** (not production).
2. Run the check against the preview:
   ```
   RC_URL=https://<preview-url> npm run release-check
   ```
   For a protected preview, also set `RC_BYPASS` to the project's "Protection Bypass for Automation" secret (Vercel → Settings → Deployment Protection). The script never prints it.
3. Exit code `0` and "OK TO PROMOTE" means the release can go out. Anything else prints "DO NOT PROMOTE" and the failing checks, so fix them and start again from step 1.
4. Deploy the same commit to production, then check `/api/version` shows the new deployment id. Keep the previous production id as the rollback target.

What it checks (desktop 1440 and mobile 360):
- every visit opens an empty chat with an empty, hidden picture panel; home start buttons never send a question by themselves;
- the 3D model really appears on screen (lit pixels, not an empty panel) for the human body (including the Gujarati "સૌથી આંગો … 3D લેઆઉટ" wording), heart, atom and earth questions in English, Gujarati and Hindi;
- one question gives exactly one student message and one teacher message (no double greeting, no unprompted message);
- every sidebar page opens without console errors or crashes;
- answer length: a whole-body Gujarati question and a broad history question are full lessons, a simple fact stays short, and long answers end with a finished sentence (3 real AI calls; set `RC_AI=0` to skip them when the daily quota is low);
- voice: `/api/tts` returns real audio with word timings in Gujarati, Hindi and English.

Screenshots and `result.json` go to `release-check-out/` (or `RC_OUT`). The 3D and page checks use fixed test answers, so they cost no AI quota.

### 18.x Test key and test targets (v22): tests must never use the production quota

On 16 Nov 2026 a morning of testing used up the production key's daily free quota and Mitra stopped answering everyone. Since then:

- **Previews use the testing key.** `GEMINI_TEST_KEY_ENCODED` (Preview only) is the Gemini key on every preview deployment. Production keeps `GEMINI_API_KEY_ENCODED`. Do not add the test key to Production; the code ignores it there anyway.
- **QA scripts default to a preview.** `scripts/release-check.mjs`, `scripts/qa/outlier-run.mjs`, `scripts/qa/behaviour.mjs` and `scripts/qa/live-ttfa.mjs` take their target from `RC_URL` / `U` / `B`, then `QA_URL`, then the git-ignored file `scripts/qa/.preview-url`. There is no production default any more (`scripts/qa/target.mjs`).
- **Production is protected.** Pointed at `mitra-ai-teacher.vercel.app`, the scripts switch real-AI checks off. For a light smoke test after a release set `QA_ALLOW_PROD=1`; it is capped at `QA_PROD_MAX` real-AI questions (default 5), and the behaviour suite runs stubbed.
- **Pace.** The free key has a per-minute limit. Run outlier sets one at a time with a gap: `PAR=1 GAP=8000`. A question costs about 4-5 AI calls (answer + picture planning + drawing).
- **Models.** A new key may not offer every model (for example `gemini-2.5-flash` returns 404 "no longer available to new users"). Every AI route falls back through its model list; a model that returns 404 is skipped for an hour on that server instance (`lib/quota.ts` `noteGone`). `gemini-3.1-flash-lite` is the last fallback for answers and JSON helpers. To check a key: `GET https://generativelanguage.googleapis.com/v1beta/models` with header `x-goog-api-key` (never put the key in a URL or a log).

Typical run:

```bash
QA_URL=https://<preview-url> RC_SHARE=<share link, never printed> RC_OUT=out/rc npm run release-check
U=https://<preview-url> SHARE=<share link> SET=scripts/qa/outliers-v22.json OUT=out/run PAR=1 GAP=8000 node scripts/qa/outlier-run.mjs
# after promoting, light production smoke (max 5 AI questions):
QA_ALLOW_PROD=1 RC_URL=https://mitra-ai-teacher.vercel.app npm run release-check
```
