import { describe, expect, it } from "vitest";
import {
  MAX_AUDIO_BYTES,
  MAX_IMAGE_DATA_URI_BYTES,
  getClientIp,
  isLocalRequest,
  redactSecrets,
  resolveApiKey,
  validateAudioFile,
  validateImageDataUri,
} from "@/lib/security";
import { SlidingWindowRateLimiter } from "@/lib/rate-limit";

const VALID_1PX_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

describe("isLocalRequest & resolveApiKey", () => {
  it("allows .env SARVAM_API_KEY on pure localhost without proxy headers", () => {
    const headers = new Headers({ host: "localhost:3000" });
    expect(isLocalRequest(headers)).toBe(true);

    const resolved = resolveApiKey(headers, {
      SARVAM_API_KEY: "sk_test_1234567890abcdef",
      KAAMKAR_ALLOW_PUBLIC_ENV_KEY: "false",
    });
    expect(resolved).toEqual({
      apiKey: "sk_test_1234567890abcdef",
      source: "local_env",
    });
  });

  it("blocks .env fallback on Vercel / public host and requires BYOK header", () => {
    const headers = new Headers({
      host: "kaamkar.vercel.app",
      "x-vercel-id": "bom1::abc123",
    });
    expect(isLocalRequest(headers)).toBe(false);

    const missingKey = resolveApiKey(headers, {
      SARVAM_API_KEY: "sk_test_1234567890abcdef",
      KAAMKAR_ALLOW_PUBLIC_ENV_KEY: "false",
    });
    expect(missingKey).toEqual({ apiKey: null, source: "none" });
  });

  it("blocks .env fallback when Host is spoofed to localhost behind a public proxy", () => {
    const headers = new Headers({
      host: "localhost:3000",
      "x-forwarded-host": "evil.vercel.app",
      "x-forwarded-for": "203.0.113.42",
    });
    expect(isLocalRequest(headers)).toBe(false);

    const resolved = resolveApiKey(headers, {
      SARVAM_API_KEY: "sk_test_1234567890abcdef",
      KAAMKAR_ALLOW_PUBLIC_ENV_KEY: "false",
    });
    expect(resolved).toEqual({ apiKey: null, source: "none" });
  });

  it("uses valid x-sarvam-api-key header cleanly on public deployments", () => {
    const headers = new Headers({
      host: "kaamkar.vercel.app",
      "x-sarvam-api-key": "  sk_user_valid_key_998877  ",
    });
    const resolved = resolveApiKey(headers, {
      SARVAM_API_KEY: "sk_env_key_should_not_win",
    });
    expect(resolved).toEqual({
      apiKey: "sk_user_valid_key_998877",
      source: "user_header",
    });
  });

  it("rejects malformed or injection-containing x-sarvam-api-key headers", () => {
    const headers = new Headers({
      host: "kaamkar.vercel.app",
      "x-sarvam-api-key": "short",
    });
    expect(resolveApiKey(headers, {})).toEqual({ apiKey: null, source: "none" });

    const spaceHeader = new Headers({
      host: "kaamkar.vercel.app",
      "x-sarvam-api-key": "sk_valid_prefix with_spaces",
    });
    expect(resolveApiKey(spaceHeader, {})).toEqual({
      apiKey: null,
      source: "none",
    });
  });
});

describe("redactSecrets", () => {
  it("scrubs sk_ tokens, Bearer headers, subscription headers, and known env secret", () => {
    const raw =
      "Failed calling Sarvam: api-subscription-key: sk_fakefixture_999999_FAKE_TEST_VALUE_000 and Bearer tok_1234567890abcdef";
    const scrubbed = redactSecrets(raw, "custom_exact_secret_value");
    expect(scrubbed).not.toContain("sk_fakefixture");
    expect(scrubbed).not.toContain("FAKE_TEST_VALUE");
    expect(scrubbed).not.toContain("tok_1234567890abcdef");
    expect(scrubbed).toContain("[REDACTED");

    expect(redactSecrets("err custom_exact_secret_value", "custom_exact_secret_value")).toBe(
      "err [REDACTED_KEY]"
    );
  });
});

describe("validateImageDataUri & validateAudioFile", () => {
  it("accepts a real PNG data URI and inspects magic bytes", () => {
    const uri = `data:image/png;base64,${VALID_1PX_PNG_BASE64}`;
    const result = validateImageDataUri(uri);
    expect(result.mimeType).toBe("image/png");
    expect(result.byteLength).toBeGreaterThan(20);
  });

  it("rejects SVG or spoofed PNG headers disguised as image/png", () => {
    const fakeSvgBase64 = Buffer.from("<svg onload=alert(1)>").toString("base64");
    expect(() => validateImageDataUri(`data:image/png;base64,${fakeSvgBase64}`)).toThrow();
    expect(() => validateImageDataUri(`data:image/svg+xml;base64,${fakeSvgBase64}`)).toThrow();
  });

  it("rejects oversized image data URIs (> 4 MB)", () => {
    const huge = Buffer.alloc(MAX_IMAGE_DATA_URI_BYTES + 32, 0);
    // Prepend PNG magic header so size limit triggers specifically
    huge[0] = 0x89;
    huge[1] = 0x50;
    huge[2] = 0x4e;
    huge[3] = 0x47;
    const uri = `data:image/png;base64,${huge.toString("base64")}`;
    expect(() => validateImageDataUri(uri)).toThrow(/4 MB/i);
  });

  it("validates allowed audio files and rejects oversized or invalid uploads", () => {
    const ok = validateAudioFile({
      name: "defense.webm",
      type: "audio/webm;codecs=opus",
      size: 2048,
    });
    expect(ok.safeExtension).toBe("webm");

    expect(() =>
      validateAudioFile({ name: "script.exe", type: "application/x-msdownload", size: 512 })
    ).toThrow();

    expect(() =>
      validateAudioFile({ name: "huge.wav", type: "audio/wav", size: MAX_AUDIO_BYTES + 1 })
    ).toThrow(/5 MB/i);
  });
});

describe("getClientIp & SlidingWindowRateLimiter", () => {
  it("extracts sanitized IP and enforces sliding window limits", () => {
    const ip = getClientIp(new Headers({ "x-forwarded-for": "198.51.100.2, 10.0.0.1" }));
    expect(ip).toBe("198.51.100.2");

    const limiter = new SlidingWindowRateLimiter({ windowMs: 10_000, maxRequests: 2 });
    expect(limiter.check("198.51.100.2", 1000).allowed).toBe(true);
    expect(limiter.check("198.51.100.2", 2000).allowed).toBe(true);
    const blocked = limiter.check("198.51.100.2", 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    // After window expires
    expect(limiter.check("198.51.100.2", 12_000).allowed).toBe(true);
  });
});
