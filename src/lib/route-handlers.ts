import { NextResponse } from "next/server";
import { z } from "zod";
import {
  runJudgment,
  translateCourtVerdict,
  type AudioUploadInput,
  type SarvamJudgeClient,
} from "./judge-engine";
import { isSupportedLanguage, isSupportedPersona } from "./personas";
import { apiRateLimiter, type SlidingWindowRateLimiter } from "./rate-limit";
import { createSarvamJudgeClient } from "./sarvam";
import {
  getClientIp,
  isLocalRequest,
  redactSecrets,
  resolveApiKey,
  validateAudioFile,
  validateImageDataUri,
} from "./security";

export interface RouteDeps {
  env?: Record<string, string | undefined>;
  createClient?: (apiKey: string) => SarvamJudgeClient;
  rateLimiter?: SlidingWindowRateLimiter;
}

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

const judgeBaseSchema = z.object({
  sprintGoal: z
    .string()
    .trim()
    .min(3, "State a short sprint goal (at least 3 characters).")
    .max(280, "Sprint goal must be 280 characters or fewer."),
  defenseText: z
    .string()
    .trim()
    .max(2000, "Defense text must be 2,000 characters or fewer.")
    .optional(),
  personaId: z.string().refine(isSupportedPersona, "Unsupported coach persona."),
  languageCode: z.string().refine(isSupportedLanguage, "Unsupported Indian language."),
  screenshotDataUri: z.string().optional(),
});

const translateBodySchema = z.object({
  roastHeadline: z.string().trim().min(1).max(200),
  roastText: z.string().trim().min(1).max(800),
  tacticalNextStep: z.string().trim().min(1).max(300),
  sourceLanguageCode: z.string().trim().max(16).optional(),
  targetLanguageCode: z.string().refine(isSupportedLanguage, "Unsupported target language."),
});

function jsonError(message: string, status: number, extraHeaders?: Record<string, string>) {
  return NextResponse.json(
    { error: message },
    { status, headers: { ...NO_STORE_HEADERS, ...extraHeaders } }
  );
}

function authorizeAndRateLimit(request: Request, deps: RouteDeps = {}) {
  const limiter = deps.rateLimiter ?? apiRateLimiter;
  const ip = getClientIp(request.headers);
  const limit = limiter.check(ip);
  if (!limit.allowed) {
    return {
      errorResponse: jsonError(
        `Too many courtroom filings. Please wait ${limit.retryAfterSeconds}s and try again.`,
        429,
        { "Retry-After": String(limit.retryAfterSeconds) }
      ),
      apiKey: null as string | null,
    };
  }

  const resolved = resolveApiKey(request.headers, deps.env ?? process.env);
  if (!resolved.apiKey) {
    return {
      errorResponse: jsonError(
        "Sarvam API key required. Enter your sk_ key in Key Vault or launch Zero-Credit Demo Cases.",
        401
      ),
      apiKey: null as string | null,
    };
  }

  return { errorResponse: null, apiKey: resolved.apiKey };
}

function errorStatusFor(err: unknown): number {
  if (err && typeof err === "object" && "statusCode" in err) {
    const code = (err as { statusCode?: number }).statusCode;
    if (code === 401 || code === 402 || code === 403 || code === 429) {
      return code;
    }
    return 502;
  }
  const msg = err instanceof Error ? err.message : "";
  if (
    /screenshot|audio|format|4 MB|5 MB|defense|validation|invalid/i.test(msg)
  ) {
    return 400;
  }
  return 502;
}

export async function handleHealth(
  request: Request,
  env: Record<string, string | undefined> = process.env
) {
  const isLocalHost = isLocalRequest(request.headers);
  const noHeaderHeaders = new Headers(request.headers);
  noHeaderHeaders.delete("x-sarvam-api-key");
  const serverResolved = resolveApiKey(noHeaderHeaders, env);
  const serverKeyAvailable = Boolean(serverResolved.apiKey);

  return NextResponse.json(
    {
      ok: true,
      isLocalHost,
      serverKeyAvailable,
      byokRequired: !serverKeyAvailable,
      demoModeAvailable: true,
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}

export async function handleJudge(request: Request, deps: RouteDeps = {}) {
  const gate = authorizeAndRateLimit(request, deps);
  if (gate.errorResponse || !gate.apiKey) {
    return gate.errorResponse!;
  }

  const createClient = deps.createClient ?? createSarvamJudgeClient;
  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();

  let rawFields: Record<string, unknown>;
  let audioUpload: AudioUploadInput | undefined;

  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const rawScreenshot = form.get("screenshotDataUri");
      rawFields = {
        sprintGoal: typeof form.get("sprintGoal") === "string" ? form.get("sprintGoal") : "",
        defenseText:
          typeof form.get("defenseText") === "string" ? form.get("defenseText") : undefined,
        personaId: typeof form.get("personaId") === "string" ? form.get("personaId") : "",
        languageCode:
          typeof form.get("languageCode") === "string" ? form.get("languageCode") : "",
        screenshotDataUri:
          typeof rawScreenshot === "string" && rawScreenshot.trim().length > 0
            ? rawScreenshot
            : undefined,
      };

      const audioEntry = form.get("audio");
      if (audioEntry && typeof audioEntry !== "string") {
        const meta = validateAudioFile({
          name: audioEntry.name || "defense.webm",
          type: audioEntry.type || "audio/webm",
          size: audioEntry.size,
        });
        const buffer = Buffer.from(await audioEntry.arrayBuffer());
        audioUpload = {
          buffer,
          filename: `defense.${meta.safeExtension}`,
          mimeType: audioEntry.type || `audio/${meta.safeExtension}`,
        };
      }
    } else {
      rawFields = (await request.json()) as Record<string, unknown>;
    }
  } catch (parseErr) {
    const safeMsg = redactSecrets(
      parseErr instanceof Error ? parseErr.message : "Invalid request payload",
      gate.apiKey
    );
    return jsonError(safeMsg, 400);
  }

  const parsed = judgeBaseSchema.safeParse(rawFields);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid request input.", 400);
  }

  const typedDefense = parsed.data.defenseText?.trim() ?? "";
  if (!audioUpload && typedDefense.length < 3) {
    return jsonError(
      "Record a voice defense or type at least 3 characters describing what you shipped.",
      400
    );
  }

  let validatedScreenshotUri: string | undefined;
  if (parsed.data.screenshotDataUri) {
    try {
      validatedScreenshotUri = validateImageDataUri(parsed.data.screenshotDataUri).dataUri;
    } catch (imgErr) {
      return jsonError(
        imgErr instanceof Error ? imgErr.message : "Invalid screenshot proof.",
        400
      );
    }
  }

  try {
    const client = createClient(gate.apiKey);
    const result = await runJudgment(client, {
      sprintGoal: parsed.data.sprintGoal,
      defenseText: typedDefense || undefined,
      audioUpload,
      screenshotDataUri: validatedScreenshotUri,
      personaId: parsed.data.personaId,
      languageCode: parsed.data.languageCode,
    });

    return NextResponse.json(result, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    const safeMessage = redactSecrets(
      err instanceof Error ? err.message : "Courtroom evaluation failed.",
      gate.apiKey
    );
    return jsonError(safeMessage, errorStatusFor(err));
  }
}

export async function handleTranslate(request: Request, deps: RouteDeps = {}) {
  const gate = authorizeAndRateLimit(request, deps);
  if (gate.errorResponse || !gate.apiKey) {
    return gate.errorResponse!;
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Invalid JSON payload.", 400);
  }

  const parsed = translateBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid translation input.", 400);
  }

  const createClient = deps.createClient ?? createSarvamJudgeClient;

  try {
    const client = createClient(gate.apiKey);
    const translated = await translateCourtVerdict(client, parsed.data);
    return NextResponse.json(translated, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    const safeMessage = redactSecrets(
      err instanceof Error ? err.message : "Translation failed.",
      gate.apiKey
    );
    return jsonError(safeMessage, errorStatusFor(err));
  }
}
