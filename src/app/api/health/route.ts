import type { NextRequest } from "next/server";
import { handleHealth } from "@/lib/route-handlers";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return handleHealth(request);
}
