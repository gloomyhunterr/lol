import path from "node:path";

export const MAX_IMAGE_DATA_URI_BYTES = 4 * 1024 * 1024;
export const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

export type AllowedImageMime = "image/png" | "image/jpeg" | "image/webp";

const ALLOWED_AUDIO_EXTENSIONS = new Set([
  "wav",
  "mp3",
  "webm",
  "ogg",
  "m4a",
  "mp4",
  "aac",
  "flac",
]);

const ALLOWED_AUDIO_MIME_PREFIXES = [
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mpeg",
  "audio/mp3",
  "audio/webm",
  "video/webm",
  "audio/ogg",
  "audio/mp4",
  "video/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/flac",
];

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const API_KEY_PATTERN = /^[\x21-\x7E]{12,256}$/;
const DATA_URI_PATTERN = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;

export interface ResolvedApiKey {
  apiKey: string | null;
  source: "user_header" | "local_env" | "public_env" | "none";
}

function normalizeHostname(rawHost: string | null): string {
  if (!rawHost) return "";
  const first = rawHost.split(",")[0]?.trim().toLowerCase() ?? "";
  if (first.startsWith("[")) {
    const endBracket = first.indexOf("]");
    return endBracket > 0 ? first.slice(0, endBracket + 1) : first;
  }
  return first.replace(/:\d+$/, "");
}

function hasOnlyLocalIp(rawHeader: string | null): boolean {
  if (!rawHeader) return true;
  const parts = rawHeader.split(",").map((p) => p.trim().toLowerCase()).filter(Boolean);
  if (parts.length === 0) return true;
  return parts.every((ip) => ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1");
}

/**
 * Allows fallback to server .env SARVAM_API_KEY only for unproxied local loopback requests,
 * preventing accidental exposure when deployed behind Vercel/Render reverse proxies.
 */
export function isLocalRequest(headers: Headers): boolean {
  if (headers.get("x-vercel-id") || headers.get("x-vercel-deployment-url")) {
    return false;
  }

  const forwardedHost = headers.get("x-forwarded-host");
  if (forwardedHost && !LOCAL_HOSTS.has(normalizeHostname(forwardedHost))) {
    return false;
  }

  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor && !hasOnlyLocalIp(forwardedFor)) {
    return false;
  }

  const forwarded = headers.get("forwarded");
  if (forwarded && !/(for=127\.0\.0\.1|for="\[::1\]")/i.test(forwarded)) {
    return false;
  }

  const host = normalizeHostname(headers.get("host"));
  return LOCAL_HOSTS.has(host);
}

/**
 * Resolves the Sarvam API key cleanly from BYOK header or gated local .env.
 */
export function resolveApiKey(
  headers: Headers,
  env: Record<string, string | undefined> = process.env
): ResolvedApiKey {
  const userHeader = headers.get("x-sarvam-api-key")?.trim();
  if (userHeader) {
    if (!API_KEY_PATTERN.test(userHeader)) {
      return { apiKey: null, source: "none" };
    }
    return { apiKey: userHeader, source: "user_header" };
  }

  const envKey = env.SARVAM_API_KEY?.trim();
  if (!envKey || !API_KEY_PATTERN.test(envKey)) {
    return { apiKey: null, source: "none" };
  }

  if (isLocalRequest(headers)) {
    return { apiKey: envKey, source: "local_env" };
  }

  if (env.KAAMKAR_ALLOW_PUBLIC_ENV_KEY === "true") {
    return { apiKey: envKey, source: "public_env" };
  }

  return { apiKey: null, source: "none" };
}

/**
 * Scrubs secret tokens and subscription keys before any log or HTTP error leaves the server.
 */
export function redactSecrets(input: string, knownSecret?: string): string {
  let out = input;
  const envSecret = (knownSecret ?? process.env.SARVAM_API_KEY ?? "").trim();
  if (envSecret.length >= 8) {
    out = out.split(envSecret).join("[REDACTED_KEY]");
  }
  out = out.replace(/\bsk_[A-Za-z0-9_-]{4,}\b/g, "[REDACTED_KEY]");
  out = out.replace(/\bBearer\s+[A-Za-z0-9._-]{8,}\b/gi, "Bearer [REDACTED]");
  out = out.replace(
    /api[-_]?subscription[-_]?key\s*[:=]\s*[^\s,;'"`]+/gi,
    "api-subscription-key=[REDACTED]"
  );
  return out;
}

function hasValidMagicBytes(mime: AllowedImageMime, buf: Buffer): boolean {
  if (mime === "image/png") {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mime === "image/jpeg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/webp") {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

/**
 * Strictly validates image data URIs by allowlisted MIME, base64 grammar, decoded byte size (<= 4 MB),
 * and magic-byte signature so spoofed SVG/HTML payloads cannot pass through.
 */
export function validateImageDataUri(dataUri: string): {
  mimeType: AllowedImageMime;
  base64Data: string;
  byteLength: number;
  dataUri: string;
} {
  const trimmed = dataUri.trim();
  const match = DATA_URI_PATTERN.exec(trimmed);
  if (!match) {
    throw new Error("Screenshot must be a PNG, JPEG, or WebP base64 image.");
  }

  const mimeType = match[1] as AllowedImageMime;
  const base64Data = match[2];
  const decoded = Buffer.from(base64Data, "base64");

  if (decoded.byteLength === 0) {
    throw new Error("Screenshot image is empty.");
  }
  if (decoded.byteLength > MAX_IMAGE_DATA_URI_BYTES) {
    throw new Error("Screenshot image must be 4 MB or smaller.");
  }
  if (!hasValidMagicBytes(mimeType, decoded)) {
    throw new Error("Screenshot content does not match its declared image format.");
  }

  return {
    mimeType,
    base64Data,
    byteLength: decoded.byteLength,
    dataUri: `data:${mimeType};base64,${base64Data}`,
  };
}

/**
 * Validates audio file uploads by byte size (<= 5 MB), MIME type, and safe extension allowlist.
 */
export function validateAudioFile(file: {
  name: string;
  type: string;
  size: number;
}): { safeExtension: string; byteLength: number } {
  if (file.size <= 0) {
    throw new Error("Audio recording is empty.");
  }
  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error("Audio upload must be 5 MB or smaller.");
  }

  const normalizedType = (file.type || "").toLowerCase().split(";")[0]?.trim() ?? "";
  const baseName = path.basename(file.name || "audio.webm");
  const extMatch = /\.([a-z0-9]{2,5})$/i.exec(baseName);
  const rawExt = extMatch?.[1]?.toLowerCase() ?? "";

  const mimeAllowed =
    normalizedType.length > 0 &&
    ALLOWED_AUDIO_MIME_PREFIXES.some((prefix) => normalizedType === prefix);
  const extAllowed = ALLOWED_AUDIO_EXTENSIONS.has(rawExt);

  if (!mimeAllowed && !extAllowed) {
    throw new Error("Unsupported audio format. Use WAV, MP3, WebM, OGG, M4A, AAC, or FLAC.");
  }

  const inferredExt = extAllowed
    ? rawExt
    : normalizedType.includes("wav")
      ? "wav"
      : normalizedType.includes("mpeg") || normalizedType.includes("mp3")
        ? "mp3"
        : normalizedType.includes("ogg")
          ? "ogg"
          : normalizedType.includes("mp4") || normalizedType.includes("m4a")
            ? "m4a"
            : "webm";

  return {
    safeExtension: inferredExt,
    byteLength: file.size,
  };
}

export function getClientIp(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return "local";
}
