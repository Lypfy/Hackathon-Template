"use client";
import { useState } from "react";

export default function AIDemo() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  async function request(path: string, body: BodyInit, headers?: HeadersInit) {
    setBusy(true); setResult("");
    try {
      const response = await fetch(`/api/python/${path}`, { method: "POST", body, headers: { ...headers, "X-App-Request": "1" } });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail ?? data));
      setResult(data.text ?? JSON.stringify(data, null, 2));
    } catch (error) { setResult(error instanceof Error ? error.message : "Có lỗi xảy ra."); }
    finally { setBusy(false); }
  }
  return <>
    <h1 className="text-3xl font-bold">AI / Data demo</h1>
    <section><form className="space-y-4" onSubmit={e => {
      e.preventDefault(); void request("generate", JSON.stringify({ prompt }), { "Content-Type": "application/json" });
    }}>
      <label className="block">Yêu cầu cho AI<textarea required maxLength={4000} value={prompt} onChange={e => setPrompt(e.target.value)} /></label>
      <button disabled={busy || !prompt.trim()}>Gửi cho AI</button>
    </form></section>
    <section><label>Thống kê CSV (UTF-8, tối đa 2 MB)
      <input type="file" accept=".csv" disabled={busy} onChange={e => {
        const file = e.target.files?.[0]; e.target.value = "";
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { setResult("CSV vượt quá 2 MB."); return; }
        const body = new FormData(); body.append("file", file); void request("analyze", body);
      }} />
    </label></section>
    <pre role="status" className="mt-6 whitespace-pre-wrap break-words">{busy ? "Đang xử lý…" : result}</pre>
  </>;
}
