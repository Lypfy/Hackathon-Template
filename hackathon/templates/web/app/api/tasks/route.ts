import { checkWrite, currentUser } from "@/server/auth";
import { database } from "@/server/db";
import type { Task } from "@/types/task";

function failure(error: unknown) {
  console.error("Task operation failed", error instanceof Error ? error.name : "Unknown error");
  return Response.json({ detail: "Không truy cập được database. Kiểm tra cấu hình PostgreSQL." }, { status: 503 });
}

export async function GET(request: Request) {
  const user = currentUser(request);
  if (!user) return Response.json({ detail: "Cần đăng nhập." }, { status: 401 });
  try {
    const { rows } = await database().query<Task>(
      "SELECT id, title, done FROM tasks WHERE owner_id = $1 ORDER BY created_at DESC", [user.id],
    );
    return Response.json(rows, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}

async function mutate(request: Request, action: "create" | "update" | "delete") {
  const user = currentUser(request);
  if (!user) return Response.json({ detail: "Cần đăng nhập." }, { status: 401 });
  if (!checkWrite(request)) return Response.json({ detail: "Yêu cầu không hợp lệ." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const id = typeof body?.id === "string" ? body.id : "";
  try {
    if (action === "create") {
      if (!title || title.length > 200) return Response.json({ detail: "Tiêu đề cần từ 1 đến 200 ký tự." }, { status: 400 });
      const { rows } = await database().query<Task>(
        "INSERT INTO tasks (owner_id, title) VALUES ($1, $2) RETURNING id, title, done", [user.id, title],
      );
      return Response.json(rows[0], { status: 201 });
    }
    if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id) || (action === "update" && typeof body.done !== "boolean")) {
      return Response.json({ detail: "Công việc hoặc trạng thái không hợp lệ." }, { status: 400 });
    }
    const result = action === "update"
      ? await database().query("UPDATE tasks SET done = $3 WHERE id = $1 AND owner_id = $2", [id, user.id, body.done])
      : await database().query("DELETE FROM tasks WHERE id = $1 AND owner_id = $2", [id, user.id]);
    return result.rowCount ? new Response(null, { status: 204 })
      : Response.json({ detail: "Không tìm thấy công việc." }, { status: 404 });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) { return mutate(request, "create"); }
export async function PATCH(request: Request) { return mutate(request, "update"); }
export async function DELETE(request: Request) { return mutate(request, "delete"); }
