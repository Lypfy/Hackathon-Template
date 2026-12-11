import type { NextRequest } from "next/server";
import sql from "mssql";
import { checkWrite, currentUser } from "@/server/auth";
import { database } from "@/server/db";
import type { Task } from "@/types/task";

function failure(error: unknown) {
  console.error("Task operation failed", error instanceof Error ? error.name : "Unknown error");
  return Response.json({ detail: "Không truy cập được database. Kiểm tra cấu hình SQL Server." }, { status: 503 });
}

export async function GET(request: NextRequest) {
  const user = await currentUser(request);
  if (!user) return Response.json({ detail: "Cần đăng nhập." }, { status: 401 });
  try {
    const result = await (await database()).request()
      .input("owner", sql.NVarChar(128), user.id)
      .query<Task>("SELECT id, title, done FROM dbo.tasks WHERE owner_id = @owner ORDER BY created_at DESC");
    return Response.json(result.recordset, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}

async function mutate(request: NextRequest, action: "create" | "update" | "delete") {
  const user = await currentUser(request);
  if (!user) return Response.json({ detail: "Cần đăng nhập." }, { status: 401 });
  if (!checkWrite(request)) return Response.json({ detail: "Yêu cầu không hợp lệ." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const id = typeof body?.id === "string" ? body.id : "";
  try {
    if (action === "create") {
      if (!title || title.length > 200) return Response.json({ detail: "Tiêu đề cần từ 1 đến 200 ký tự." }, { status: 400 });
      const result = await (await database()).request()
        .input("owner", sql.NVarChar(128), user.id)
        .input("title", sql.NVarChar(200), title)
        .query<Task>("INSERT INTO dbo.tasks (owner_id, title) OUTPUT INSERTED.id, INSERTED.title, INSERTED.done VALUES (@owner, @title)");
      return Response.json(result.recordset[0], { status: 201 });
    }
    if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id) || (action === "update" && typeof body.done !== "boolean")) {
      return Response.json({ detail: "Công việc hoặc trạng thái không hợp lệ." }, { status: 400 });
    }
    const query = (await database()).request()
      .input("id", sql.UniqueIdentifier, id)
      .input("owner", sql.NVarChar(128), user.id);
    const result = action === "update"
      ? await query.input("done", sql.Bit, body.done).query("UPDATE dbo.tasks SET done = @done WHERE id = @id AND owner_id = @owner")
      : await query.query("DELETE FROM dbo.tasks WHERE id = @id AND owner_id = @owner");
    return result.rowsAffected[0] ? new Response(null, { status: 204 })
      : Response.json({ detail: "Không tìm thấy công việc." }, { status: 404 });
  } catch (error) { return failure(error); }
}

export async function POST(request: NextRequest) { return mutate(request, "create"); }
export async function PATCH(request: NextRequest) { return mutate(request, "update"); }
export async function DELETE(request: NextRequest) { return mutate(request, "delete"); }
