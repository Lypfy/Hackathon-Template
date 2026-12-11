import { NextRequest } from "next/server";
import { checkWrite, currentUser } from "@/server/auth";
import { proxyPythonRequest } from "@/server/services/python-proxy";

export const maxDuration = 60;

export async function POST(request: NextRequest, context: { params: Promise<{ action: string }> }) {
  if (!(await currentUser(request))) return Response.json({ detail: "Cần đăng nhập hoặc bật chế độ local." }, { status: 401 });
  if (!checkWrite(request)) return Response.json({ detail: "Yêu cầu không hợp lệ." }, { status: 403 });
  const { action } = await context.params;
  return proxyPythonRequest(request, action);
}
