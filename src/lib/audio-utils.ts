/**
 * Synthesizes a short courtroom gavel chime via browser WebAudio API without external sound files.
 */
export function playGavelBell(): void {
  if (typeof window === "undefined") return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [440, 660].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.48);
    });

    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore autoplay or WebAudio restrictions cleanly.
  }
}

/**
 * Compresses pasted or uploaded PNG/JPEG/WebP screenshots cleanly inside an offscreen canvas
 * so serverless payload size stays under 2 MB while preserving legible text for Clef Vision.
 */
export function readAndCompressScreenshot(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const allowed = new Set(["image/png", "image/jpeg", "image/webp"]);
    if (!allowed.has(file.type)) {
      reject(new Error("Only PNG, JPEG, or WebP screenshots are accepted."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read screenshot file."));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === "string" ? reader.result : "";
      const img = new Image();
      img.onerror = () => reject(new Error("Corrupted or invalid image file."));
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        // Prefer crisp JPEG at 0.86 to keep payloads fast over HTTPS.
        const encoded = canvas.toDataURL("image/jpeg", 0.86);
        resolve(encoded);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
