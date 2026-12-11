"use client";

import { useEffect, useState } from "react";
import { signIn, signOut } from "next-auth/react";
import type { Task } from "@/types/task";
import { MAX_UPLOAD_BYTES } from "@/types/upload";

async function api(path: string, options?: RequestInit) {
  const response = await fetch(path, options);
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.detail ?? "Không thực hiện được yêu cầu.");
  }
  return response;
}

function changeTask(method: string, payload: object) {
  return api("/api/tasks", {
    method,
    headers: { "Content-Type": "application/json", "X-App-Request": "1" },
    body: JSON.stringify(payload),
  });
}

export default function TasksDemo() {
  const [session, setSession] = useState<{ user: { name: string } | null; entraEnabled: boolean }>();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [download, setDownload] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    async function load() {
      const sessionInfo = await (await api("/api/session", options)).json();
      setSession(sessionInfo);
      if (sessionInfo.user) setTasks(await (await api("/api/tasks", options)).json());
    }
    void load().catch(error => {
      if (!controller.signal.aborted) setMessage(error.message);
    });
    return () => controller.abort();
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try { await action(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Có lỗi xảy ra."); }
    finally { setBusy(false); }
  }

  return <>
    <h1 className="text-3xl font-bold">Hackathon Azure Starter</h1>
    <p className="mt-2">Đăng nhập, quản lý công việc và lưu file riêng tư.</p>
    <p role="status" className="mt-4">{message}</p>

    {session?.user ? <>
      <section className="flex items-center justify-between gap-4">
        <span>{session.user.name}</span>
        {session.entraEnabled && <button onClick={() => void signOut({ callbackUrl: "/" })}>Đăng xuất</button>}
      </section>
      <section>
        <h2 className="mb-4 text-xl font-semibold">Công việc của tôi</h2>
        <form className="flex gap-3" onSubmit={event => {
          event.preventDefault();
          void run(async () => {
            const task = await (await changeTask("POST", { title })).json();
            setTasks(current => [task, ...current]);
            setTitle("");
          });
        }}>
          <input aria-label="Công việc mới" maxLength={200} required value={title} onChange={event => setTitle(event.target.value)} />
          <button disabled={busy || !title.trim()}>Thêm</button>
        </form>
        <ul className="mt-4 space-y-3">
          {tasks.map(task => <li key={task.id} className="flex items-center gap-3">
            <span className={`flex-1 ${task.done ? "line-through" : ""}`}>{task.title}</span>
            <button disabled={busy} onClick={() => void run(async () => {
              await changeTask("PATCH", { id: task.id, done: !task.done });
              setTasks(current => current.map(item => item.id === task.id ? { ...item, done: !task.done } : item));
            })}>{task.done ? "Mở lại" : "Hoàn thành"}</button>
            <button disabled={busy} onClick={() => void run(async () => {
              await changeTask("DELETE", { id: task.id });
              setTasks(current => current.filter(item => item.id !== task.id));
            })}>Xóa</button>
          </li>)}
        </ul>
      </section>
      <section>
        <h2 className="mb-4 text-xl font-semibold">Upload file (tối đa 4 MB)</h2>
        <input aria-label="Chọn file" type="file" disabled={busy} onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          void run(async () => {
            setDownload("");
            if (file.size > MAX_UPLOAD_BYTES) throw new Error("File vượt quá 4 MB.");
            const response = await api("/api/files", {
              method: "POST",
              headers: { "X-App-Request": "1", "X-File-Name": encodeURIComponent(file.name) },
              body: file,
            });
            setDownload((await response.json()).url);
          });
        }} />
        {download && <a className="mt-3 block" href={download}>Tải xuống file vừa upload</a>}
      </section>
    </> : session?.entraEnabled
      ? <button onClick={() => void signIn("azure-ad", { callbackUrl: "/" })}>Đăng nhập Microsoft</button>
      : session && <p>Chưa cấu hình đăng nhập Microsoft Entra. Xem README để chạy thử hoặc triển khai.</p>}
  </>;
}
