import { Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { currentUser } from "@/server/auth";
import { blobName, uploads } from "@/server/blob";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser(request);
  if (!user) return Response.json({ detail: "Cần đăng nhập." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return new Response(null, { status: 404 });
  try {
    const result = await uploads().getBlobClient(blobName(user.id, id)).download();
    if (!(result.readableStreamBody instanceof Readable)) return new Response(null, { status: 502 });
    const storedName = result.metadata?.filename ?? "";
    const encodedName = /^(?:[a-zA-Z0-9_.!~*-]|%[a-fA-F0-9]{2})+$/.test(storedName.replaceAll("'", "%27"))
      ? storedName.replaceAll("'", "%27") : id;
    return new Response(Readable.toWeb(result.readableStreamBody) as ReadableStream<Uint8Array>, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${id}"; filename*=UTF-8''${encodedName}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    return new Response(null, { status: status === 404 ? 404 : 503 });
  }
}
