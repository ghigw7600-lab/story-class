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
      // 텔레그램은 한 채널에 1분에 20개 정도까지만 받음 → 파일 사이 3초 쉬고, "retry after N"이면 기다렸다 다시 (최대 3번)
      let msg = "";
      for (let tryNo = 0; tryNo < 4; tryNo++) {
        const fd = new FormData();
        fd.set("file", f);
        try {
          const r = await (await fetch("/admin/past/upload", { method: "POST", body: fd })).json();
          msg = r.ok ? r.msg : `✗ ${r.msg}`;
          const wait = Number(String(r.msg).match(/retry after (\d+)/)?.[1] ?? 0);
          if (r.ok || !wait) break;
          setLog([...out, `⏳ ${f.name}: 텔레그램이 잠깐 쉬래요 — ${wait + 2}초 뒤 다시 올려요`]);
          await new Promise((res) => setTimeout(res, (wait + 2) * 1000));
        } catch (e) { msg = `✗ ${f.name}: ${String(e)}`; break; }
      }
      out.push(msg);
      setLog([...out]);
      await new Promise((res) => setTimeout(res, 3000));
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
