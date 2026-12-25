# KaamKar Design Specification

**Date:** 2026-12-25
**Hackathon Track:** Sarvam AI Year-End Hackathon — *Resolution 05: Stop Procrastinating*
**Deployment Targets:** Vercel (`*.vercel.app`) + Local / Docker

---

## 1. Concept: The Focus Courtroom
KaamKar turns procrastination into an instant, unforgiving, entertaining **Proof-of-Work Tribunal**:
- You lock a sprint task in the **Focus Reactor** (5m, 15m, 25m, or *Judge Now* instant mode), pick a **language** (`hi-IN`, `ta-IN`, `te-IN`, `bn-IN`, `mr-IN`, `gu-IN`, `kn-IN`, `en-IN`), and choose a **Desi Coach Persona** (*Strict Cricket Coach*, *Disappointed Elder Sibling*, *Deadpan Staff Engineer*, *Hype Startup Founder*).
- You cannot simply tick "Done." You submit **Voice Defense** (`saaras:v4` `codemix` STT with live WebAudio waveform, plus optional typed summary) and/or **Screenshot Proof** (`Ctrl+V` / drag-and-drop parsed visually by **`clef`** multimodal Decisions API).
- **System-1 Referee (`sarvam-prism` + `clef`)** evaluates `proof_valid`, `bluff_detected`, and `effort_score` with structured probabilities.
- **`sarvam-105b`** crafts a razor-sharp spoken verdict + **1 concrete 5-minute unstick micro-step**, synthesized via **`bulbul:v4-flash`** expressive persona voices (or **`bulbul:v3`** fallback for languages without persona IDs) and optionally translated with **`mayura:v1`**.
- **Instant 0-Credit Judge Showcase:** Two pre-baked real Sarvam demo cases ("Weak Excuse Caught" & "Shipped Real Work") play immediately with zero API key or credit burn.
- **Excuse Graveyard & Share Card:** Persists streaks, proof scores, and caught excuses in `localStorage` and exports a custom Canvas PNG Verdict Card for `#SarvamYearEndHackathon`.

## 2. Security & Credit-Protection Requirements
- **Strict BYOK on Public Deployments:** `.env.local` fallback is allowed **only** on loopback (`localhost`, `127.0.0.1`, `::1`) without non-local proxy headers unless `KAAMKAR_ALLOW_PUBLIC_ENV_KEY=true`.
- **Zero Key Leakage:** API keys are sent via request header (`x-sarvam-api-key`) to `/api/*` Route Handlers only, never logged, never stored on disk on the server, and scrubbed from every error message via `redactSecrets()`.
- **Validation & Rate Limiting:** All `/api/*` routes validate payloads with `zod`, cap audio (`<= 5 MB`) and screenshot (`<= 4 MB`, PNG/JPEG/WEBP data URI), and enforce sliding-window rate limiting per IP.
- **Hardened HTTP Headers:** CSP (`frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: microphone=(self)`.
