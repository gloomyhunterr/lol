import type { NextRequest } from "next/server";
import { handleJudge } from "@/lib/route-handlers";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  return handleJudge(request);
}
