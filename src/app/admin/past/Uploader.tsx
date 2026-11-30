"use client";
import { useState } from "react";

// 여러 파일을 골라도 하나씩 차례로 보냄
export default function Uploader() {
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  async function go(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const out: string[] = [];
    for (const f of Array.from(files)) {
      if (f.size > 4_300_000) { out.push(`✗ ${f.name}: 4MB가 넘어요`); setLog([...out]); continue; }
      const fd = new FormData();
      fd.set("file", f);
      try {
        const r = await (await fetch("/admin/past/upload", { method: "POST", body: fd })).json();
        out.push(r.ok ? r.msg : `✗ ${r.msg}`);
      } catch (e) { out.push(`✗ ${f.name}: ${String(e)}`); }
      setLog([...out]);
    }
    setBusy(false);
    location.reload();
  }
  return (
    <div>
      <input type="file" multiple accept=".png,.jpg,.jpeg,.webp,.mp3,.m4a,.ogg,.wav" disabled={busy} onChange={(e) => go(e.target.files)} />
      {busy && <p className="muted">올리는 중… ({log.length}개 끝)</p>}
      {log.length > 0 && <pre style={{ whiteSpace: "pre-wrap", fontSize: 13 }}>{log.join("\n")}</pre>}
    </div>
  );
}
