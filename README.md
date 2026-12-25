# KaamKar · The Focus Courtroom

Multilingual accountability courtroom for the **Sarvam AI Year-End Hackathon (Track 05: Stop Procrastinating)**.

Tell KaamKar what you locked in for a sprint, then defend yourself by voice, text, or pasted screenshot proof. KaamKar catches vague busywork and celebrates genuine shipped artifacts across **8 Indian languages & 4 Judge Personas**.

## Sarvam AI Full-Stack Pipeline

1. **Saaras v4 (`saaras:v4`, `codemix`)** — Transcribes spoken Hinglish, Hindi, Tamil, Telugu, Kannada, Bengali, Marathi, Gujarati, or Indian English defense audio verbatim.
2. **Sarvam Prism (`sarvam-prism`) & Clef (`clef`)** — Calibrated SystemOne classifiers score `is_excuse`, `evidence_type`, `excuse_severity`, and (`clef` when screenshot proof is attached) visual `proof_match` against the stated sprint goal.
3. **Sarvam 105B (`sarvam-105b`)** — Generates punchy persona-styled courtroom verdicts & tactical 15-minute next actions.
4. **Bulbul (`bulbul:v4-flash` / `bulbul:v3`)** — Speaks the verdict aloud in the selected coach voice and Indian language.
5. **Mayura (`mayura:v1`)** — One-click colloquial translation of any live verdict across 8 languages.

## Zero-Credit Hackathon Demo Mode

Click either **Demo 01 (Caught Procrastinating)** or **Demo 02 (Verified Shipped Receipts)** in the showcase bar to hear pre-baked Sarvam Bulbul audio and inspect calibrated telemetry with **0 API credits** and no API key required.

## Security Model

- Public / Vercel deployments strictly enforce **BYOK (`x-sarvam-api-key`)** stored only in browser `sessionStorage` and wiped on tab close.
- Server `.env.local` fallback is blocked whenever proxy forwarding headers or non-local hostnames appear unless `KAAMKAR_ALLOW_PUBLIC_ENV_KEY=true`.
- Secret tokens are redacted before logs or HTTP error responses leave the server.
- Images (`<= 4 MB`, PNG/JPEG/WebP magic-byte checked) and audio (`<= 5 MB`) undergo strict MIME, magic-byte, and Zod validation plus per-IP sliding-window rate limiting and CSP headers.

## Local Development

```bash
npm install
cp .env.example .env.local # optionally add your SARVAM_API_KEY for localhost use
npm run dev
```

## Deploy to Vercel

1. Push repository to GitHub (`.env.local` is gitignored).
2. Import project in Vercel (`Next.js` framework preset auto-detected).
3. Leave `SARVAM_API_KEY` unset on Vercel (recommended public BYOK mode) so visitors use Zero-Credit Demo Mode or their own `sk_` key cleanly.

## Verification

```bash
npm run test
npm run typecheck
npm run lint
npm run build
```
