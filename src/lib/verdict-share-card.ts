import { getPersonaById } from "./personas";
import type { JudgeResult } from "./types";

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.length > lines.join(" ").split(/\s+/).length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,!?;:]+$/, "")}…`;
  }
  return lines;
}

/**
 * Renders an editorial 1080x1200 Focus Courtroom docket card to an HTML5 Canvas and triggers PNG download.
 */
export function downloadVerdictCardPng(result: JudgeResult): void {
  if (typeof document === "undefined") return;

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isBusted = result.verdict === "BUSTED";
  const accent = isBusted ? "#D92D20" : "#127A4B";
  const persona = getPersonaById(result.personaId);

  // Paper backdrop + court docket grid
  ctx.fillStyle = "#FBF8F3";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(20, 17, 15, 0.05)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Main outer frame
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(64, 64, 952, 1072);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#14110F";
  ctx.strokeRect(64, 64, 952, 1072);

  // Hard offset shadow accent
  ctx.fillStyle = "#14110F";
  ctx.fillRect(74, 1136, 948, 12);
  ctx.fillRect(1016, 74, 12, 1074);

  // Top Header Strip
  ctx.fillStyle = "#14110F";
  ctx.fillRect(64, 64, 952, 88);
  ctx.fillStyle = "#FBF8F3";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("KAAMKAR · FOCUS COURTROOM", 96, 118);

  ctx.fillStyle = "#FF4D00";
  ctx.textAlign = "right";
  ctx.font = "bold 20px monospace";
  ctx.fillText(`JUDGE: ${persona.name.toUpperCase()}`, 984, 118);
  ctx.textAlign = "left";

  // Verdict Stamp Seal
  ctx.save();
  ctx.translate(820, 268);
  ctx.rotate(-0.08);
  ctx.lineWidth = 6;
  ctx.strokeStyle = accent;
  ctx.fillStyle = isBusted ? "#FEF2F2" : "#ECFDF3";
  ctx.fillRect(-150, -52, 300, 104);
  ctx.strokeRect(-150, -52, 300, 104);
  ctx.fillStyle = accent;
  ctx.textAlign = "center";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText(result.verdict, 0, 14);
  ctx.restore();
  ctx.textAlign = "left";

  // Goal label + text
  ctx.fillStyle = "#5A534C";
  ctx.font = "bold 20px monospace";
  ctx.fillText("STATED SPRINT GOAL", 104, 214);

  ctx.fillStyle = "#14110F";
  ctx.font = "bold 30px sans-serif";
  const goalLines = wrapLines(ctx, result.sprintGoal, 520, 3);
  goalLines.forEach((line, i) => ctx.fillText(line, 104, 256 + i * 38));

  // Divider
  ctx.strokeStyle = "#14110F";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(104, 390);
  ctx.lineTo(976, 390);
  ctx.stroke();

  // Telemetry metrics row
  ctx.fillStyle = "#F4EEE4";
  ctx.fillRect(104, 420, 270, 116);
  ctx.strokeRect(104, 420, 270, 116);
  ctx.fillRect(398, 420, 270, 116);
  ctx.strokeRect(398, 420, 270, 116);
  ctx.fillRect(692, 420, 284, 116);
  ctx.strokeRect(692, 420, 284, 116);

  ctx.fillStyle = "#5A534C";
  ctx.font = "bold 18px monospace";
  ctx.fillText("EXCUSE INDEX", 126, 456);
  ctx.fillText("PROOF MATCH", 420, 456);
  ctx.fillText("EVIDENCE CLASS", 714, 456);

  ctx.fillStyle = accent;
  ctx.font = "bold 46px monospace";
  ctx.fillText(`${result.excuseIndex}%`, 126, 512);

  ctx.fillStyle = "#14110F";
  ctx.fillText(`${result.proofMatchPercent}%`, 420, 512);
  ctx.font = "bold 24px monospace";
  ctx.fillText(result.telemetry.evidenceType.toUpperCase(), 714, 504);

  // Roast headline & courtroom verdict
  ctx.fillStyle = accent;
  ctx.font = "bold 36px sans-serif";
  const headLines = wrapLines(ctx, result.roastHeadline, 860, 2);
  headLines.forEach((line, i) => ctx.fillText(line, 104, 608 + i * 44));

  ctx.fillStyle = "#14110F";
  ctx.font = "500 28px sans-serif";
  const roastLines = wrapLines(ctx, result.roastText, 860, 6);
  roastLines.forEach((line, i) => ctx.fillText(line, 104, 712 + i * 40));

  // Tactical Order box
  ctx.fillStyle = "#FFF0E8";
  ctx.fillRect(104, 962, 872, 108);
  ctx.strokeStyle = "#FF4D00";
  ctx.lineWidth = 3;
  ctx.strokeRect(104, 962, 872, 108);

  ctx.fillStyle = "#FF4D00";
  ctx.font = "bold 18px monospace";
  ctx.fillText("NEXT 15-MIN TACTICAL ORDER", 126, 996);

  ctx.fillStyle = "#14110F";
  ctx.font = "bold 21px sans-serif";
  const stepLines = wrapLines(ctx, result.tacticalNextStep, 830, 2);
  stepLines.forEach((line, i) => ctx.fillText(line, 126, 1028 + i * 26));

  // Footer
  ctx.fillStyle = "#5A534C";
  ctx.font = "600 18px monospace";
  ctx.fillText(
    `SARVAM AI STACK: SAARAS v4 · ${result.telemetry.model.toUpperCase()} · 105B · ${result.ttsModelUsed.toUpperCase()} · MAYURA`,
    104,
    1110
  );

  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `kaamkar-${result.verdict.toLowerCase()}-verdict.png`;
  link.click();
}
