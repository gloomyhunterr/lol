# KaamKar Implementation Plan

> **For agentic workers:** Implement with strict TDD (`vitest`), zero live API calls in tests, and `security-core` hardening.

**Goal:** Build KaamKar, an end-to-end "Focus Courtroom" accountability web app on Next.js App Router + TypeScript + Sarvam AI (`sarvam-prism`, `clef`, `saaras:v4`, `sarvam-105b`, `bulbul:v4-flash`/`v3`, `mayura:v1`), ready for Vercel.

**Architecture:** Server-side `/api/*` Route Handlers wrap `sarvamai` with `zod` validation, IP rate limiting, localhost-only `.env.local` fallback, and secret redaction. Client-side React UI renders the Focus Reactor sprint timer, live WebAudio mic recorder + waveform, `Ctrl+V` screenshot dropzone, animated Verdict Stamp + custom audio player, Excuse Graveyard (`localStorage`), HTML5 Canvas share-card exporter, and 0-credit pre-baked Judge Demo showcase.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, `sarvamai` 1.1.25, `zod`, `lucide-react`, Vitest.

**Spec:** [2026-12-25-kaamkar-design.md](../specs/2026-12-25-kaamkar-design.md)

## Global Constraints
- Never expose `.env.local` keys on non-local hosts unless `KAAMKAR_ALLOW_PUBLIC_ENV_KEY=true`.
- Never render or return any substring of an API key in HTTP responses, logs, or UI.
- Enforce `<= 4 MB` image data URI and `<= 5 MB` audio upload limits + strict MIME allowlists.
- All automated Vitest suites use mocked Sarvam SDK clients (0 credits spent in tests).
- Pre-baked demo generation runs at most once with short scripts (~300–400 chars total, ~₹1).

---

### Task 1: Security, Rate Limiting & Validation (`src/lib/security.ts`, `src/lib/rate-limit.ts`)
- `isLocalRequest(url, headers)` (fail-closed loopback check)
- `resolveApiKey({ headerKey, envKey, url, headers, allowPublicEnv })`
- `redactSecrets(text)`
- `validateImageDataUri(dataUri)` & `validateAudioFile(mime, size)`
- `SlidingWindowRateLimiter(maxRequests, windowMs)`
- Test with `tests/security.test.ts` (RED -> GREEN).

### Task 2: Personas, Languages & Demo Presets (`src/lib/personas.ts`, `src/lib/demo-presets.ts`)
- 8 Indian languages (`hi-IN`, `ta-IN`, `te-IN`, `bn-IN`, `mr-IN`, `gu-IN`, `kn-IN`, `en-IN`)
- 4 distinct Coach Personas (*Strict Cricket Coach*, *Disappointed Elder Sibling*, *Deadpan Staff Engineer*, *Hype Startup Founder*) with persona prompt styles and `bulbul:v4-flash` / `bulbul:v3` safe voice mapping per language.
- 2 pre-baked 0-credit demo cases (`excuse` vs `shipped`) pointing to static audio under `public/demo/`.
- Test with `tests/personas.test.ts` (RED -> GREEN).

### Task 3: Sarvam Service & Referee Engine (`src/lib/sarvam.ts`, `src/lib/judge-engine.ts`)
- `SarvamTribunalClient` adapter verified against installed `node_modules/sarvamai` TypeScript definitions:
  - `transcribeAudio` (`saaras:v4`, `codemix` / `transcribe`)
  - `judgeTextProof` (`sarvam-prism` `decisions.create` with `noul` + `score`)
  - `judgeVisualProof` (`clef` `decisions.create` with inline base64 data URI)
  - `generateCoachVerdict` (`sarvam-105b`, `reasoningEffort: "none"`, structured JSON verdict + witty coaching + 5-min micro-step)
  - `synthesizeVerdictAudio` (`bulbul:v4-flash` / `bulbul:v3`, `<= 2000` chars)
  - `translateVerdict` (`mayura:v1`)
- Fallback resilience if `sarvam-prism` or `clef` returns a transient/schema edge case so the tribunal always finishes gracefully.
- Test with `tests/judge-engine.test.ts` using fake Sarvam SDK (RED -> GREEN).

### Task 4: Next.js API Route Handlers (`src/app/api/**/route.ts`)
- `GET /api/health` (returns `{ ok: true, localEnvAvailable: boolean, publicEnvAllowed: boolean }` — zero key chars!)
- `POST /api/judge` (accepts `multipart/form-data` or JSON: task, personaId, languageCode, textDefense, optional audio blob, optional screenshot data URI -> returns transcript, decision scores, verdict, nextMicroStep, audioBase64, audioMime, modelsUsed)
- `POST /api/translate` (translates verdict + micro-step via `mayura:v1` + optional re-speak)
- Test handlers directly with `tests/api-routes.test.ts` (RED -> GREEN).

### Task 5: Focus Courtroom UI & Canvas Share Card (`src/app/**`, `src/components/**`)
- Custom typography (`Syne` / `Instrument Sans` / `JetBrains Mono`) and tactile dark obsidian + burnt vermilion + emerald/amber verdict styling.
- Components: `HeaderBar`, `SprintReactor`, `ProofTribunal` (live WebAudio mic waveform + `Ctrl+V` / drop screenshot preview), `VerdictStage` (animated rubber stamp + custom audio visualizer player + 1-click Mayura translate), `ExcuseGraveyard`, `VerdictShareCard` (HTML5 Canvas PNG download), `DemoShowcaseBar`, `KeyVaultModal`.

### Task 6: Pre-bake 2 Real Demo Audio Clips & Full End-to-End Verification
- Generate 2 ultra-short real Sarvam audio clips (`public/demo/excuse-roast.wav` & `public/demo/shipped-praise.wav`, <= 180 chars each) using `bulbul:v4-flash`.
- Run `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
- Start live server and verify visually + functionally in the `browser` subagent (zero console errors, desktop + mobile layout, instant 0-credit demo playback, canvas share card, accessibility check).
