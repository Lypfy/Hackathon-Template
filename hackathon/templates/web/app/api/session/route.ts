import type { NextRequest } from "next/server";
import { currentUser } from "@/server/auth";
import { entraEnabled } from "@/server/auth-options";

export async function GET(request: NextRequest) {
  const user = await currentUser(request);
  return Response.json({
    user: user ? { name: user.name } : null,
    entraEnabled: entraEnabled(),
  }, { headers: { "Cache-Control": "no-store" } });
}
