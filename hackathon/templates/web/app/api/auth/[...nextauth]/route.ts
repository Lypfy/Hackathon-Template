import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { authOptions, entraEnabled } from "@/server/auth-options";

async function handler(request: NextRequest, context: { params: Promise<{ nextauth: string[] }> }) {
  if (!entraEnabled()) return Response.json({ detail: "Chưa cấu hình đăng nhập Microsoft Entra." }, { status: 503 });
  return NextAuth(authOptions())(request, context);
}

export { handler as GET, handler as POST };
