# Mitra — Step 1 voice teacher

Next.js App Router + TypeScript. Local-only student profiles and history, Gemini Live voice with ephemeral tokens, and a classic Gemini transcription / explanation / native TTS pipeline. No textbook database or accounts.

## Development
Set `GEMINI_API_KEY` as a server-only environment variable and run `npm install && npm run dev`. Never expose this key as `NEXT_PUBLIC_*`.

- `/api/live-token`: single-use short lived Live API credentials. Realtime audio goes directly browser-to-Gemini.
- `/api/transcribe`: browser audio to Gemini transcription.
- `/api/answer`: conversation-aware Gemini answers and image understanding.
- `/api/tts`: returns 24 kHz PCM, wrapped client-side in a WAV for browser playback.

Current model discovery on this account chose `gemini-3.8-live`, `gemini-3.5-flash`, `gemini-3.5-transcribe`, and `gemini-2.5-flash-preview-tts`.

## Verified
`tests/live-test.mjs` exercises real Live audio and transcript, text answer, Gujarati TTS, and Gujarati image understanding using the supplied cell page. `tests/transcribe-test.mjs` exercises generated Gujarati audio to transcript. Browser screenshots under `screenshots/`.

## Next steps
Real-hardware testing (especially iOS Safari); add rate limiting, per-user authentication, quotas, consent and privacy flows before a public student launch. Add reconnection/session resumption for long Live calls. Avoid collecting unnecessary children's data.
