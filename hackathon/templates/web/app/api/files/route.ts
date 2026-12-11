import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { checkWrite, currentUser } from "@/server/auth";
import { blobName, uploads } from "@/server/blob";
import { MAX_UPLOAD_BYTES } from "@/types/upload";

export async function POST(request: NextRequest) {
  const user = await currentUser(request);
  if (!user) return Response.json({ detail: "Cần đăng nhập." }, { status: 401 });
  if (!checkWrite(request)) return Response.json({ detail: "Yêu cầu không hợp lệ." }, { status: 403 });

  const reader = request.body?.getReader();
  if (!reader) return Response.json({ detail: "Thiếu file." }, { status: 400 });
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_UPLOAD_BYTES) {
        await reader.cancel();
        return Response.json({ detail: "File vượt quá 4 MB." }, { status: 413 });
      }
      chunks.push(value);
    }
    if (!size) return Response.json({ detail: "File trống." }, { status: 400 });
    const id = randomUUID();
    const fileName = request.headers.get("x-file-name") ?? "";
    const metadata = /^[a-zA-Z0-9%_.!~*'()-]{1,1024}$/.test(fileName) ? { filename: fileName } : undefined;
    await uploads().getBlockBlobClient(blobName(user.id, id)).uploadData(Buffer.concat(chunks), { metadata });
    return Response.json({ url: `/api/files/${id}` }, { status: 201 });
  } catch {
    return Response.json({ detail: "Không tải được file lên Azure Blob Storage." }, { status: 503 });
  }
}
