import { NextRequest, NextResponse } from "next/server";

// Chỉ import module này từ Route Handler hoặc mã chạy trên server.
export async function proxyPythonRequest(request: NextRequest, action: string) {
  if (!["generate", "analyze"].includes(action)) return NextResponse.json({ detail: "Not found" }, { status: 404 });
  // Bound the streamed body before buffering it or forwarding it to Python.
  const reader = request.body?.getReader();
  if (!reader) return NextResponse.json({ detail: "Empty body" }, { status: 400 });
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 3 * 1024 * 1024) {
      await reader.cancel();
      return NextResponse.json({ detail: "Request too large" }, { status: 413 });
    }
    chunks.push(value);
  }
  try {
    const base = process.env.AI_API_URL || (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");
    if (!base) return NextResponse.json({ detail: "Chưa cấu hình backend Python (AI_API_URL)." }, { status: 503 });
    const response = await fetch(`${base.replace(/\/$/, "")}/${action}`, {
      method: "POST", headers: { "Content-Type": request.headers.get("content-type") ?? "application/json" },
      body: Buffer.concat(chunks), signal: AbortSignal.timeout(55000), cache: "no-store",
    });
    return new Response(await response.text(), { status: response.status, headers: { "Content-Type": "application/json" } });
  } catch {
    return NextResponse.json({ detail: "Không kết nối được backend Python hoặc đã quá thời gian chờ. Kiểm tra AI_API_URL." }, { status: 502 });
  }
}
