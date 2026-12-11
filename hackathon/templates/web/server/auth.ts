import "server-only";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { entraEnabled, localAuthEnabled } from "./auth-options";

export async function currentUser(request: NextRequest) {
  if (localAuthEnabled()) return { id: "local:developer", name: "Tài khoản thử local" };
  if (!entraEnabled()) return null;

  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (!token?.sub) return null;
  return { id: `entra:${token.sub}`, name: token.name ?? "Microsoft Entra" };
}

export function checkWrite(request: Request) {
  return request.headers.get("x-app-request") === "1";
}
