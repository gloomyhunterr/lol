import type { NextRequest } from "next/server";
import { handleTranslate } from "@/lib/route-handlers";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  return handleTranslate(request);
}
