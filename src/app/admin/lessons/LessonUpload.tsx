"use client";
import { useState } from "react";
import { signLessonUploads, importLesson } from "./actions";

// 수업 파일 올리기 (2026-12-12): mp3는 브라우저가 저장소로 바로 올림 → 서버엔 JSON 글자 + 저장 경로만
// (Vercel은 요청 하나에 4.5MB까지라, 예전처럼 mp3를 폼으로 보내면 '오류' 화면이 떴음)
export default function LessonUpload() {
  const [status, setStatus] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const form = e.currentTarget;
    const packFile = (form.elements.namedItem("pack") as HTMLInputElement).files?.[0];
    const audios = Array.from((form.elements.namedItem("audio") as HTMLInputElement).files ?? []);
    if (!packFile) return setErr("JSON 파일을 골라 주세요");
    setBusy(true);
    try {
      const text = await packFile.text();
      let date = "";
      try { date = String(JSON.parse(text).publish_date ?? ""); } catch { throw new Error("JSON 형식이 아니에요"); }
      const paths: Record<string, string> = {};
      if (audios.length) {
        setStatus("올리기 준비 중…");
        const r = await signLessonUploads(date, audios.map((a) => a.name));
        if ("error" in r && r.error) throw new Error(r.error);
        const files = "files" in r ? r.files ?? [] : [];
        for (let i = 0; i < audios.length; i++) {
          const a = audios[i];
          const slot = files.find((f) => f.name === a.name.toLowerCase());
          if (!slot) throw new Error(`${a.name}: 올리기 주소가 없어요`);
          setStatus(`음성 올리는 중… ${i + 1}/${audios.length} (${a.name})`);
          const res = await fetch(slot.url, { method: "PUT", headers: { "content-type": a.type || "audio/mpeg", "x-upsert": "true" }, body: a });
          if (!res.ok) throw new Error(`${a.name} 올리기 실패 (${res.status})`);
          paths[a.name.toLowerCase()] = slot.path;
        }
      }
      setStatus("저장 중…");
      const fd = new FormData();
      fd.set("pack_json", text);
      fd.set("audio_paths", JSON.stringify(paths));
      await importLesson(fd); // 끝나면 서버가 결과 화면으로 이동시킴
    } catch (x) {
      // redirect()는 '이동' 신호라 오류가 아님 → 그대로 넘김
      if (x && typeof x === "object" && "digest" in x && String((x as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw x;
      setErr(x instanceof Error ? x.message : String(x));
      setStatus("");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={go} className="card">
      <p className="muted">제작 도구가 만든 하루 묶음 JSON과 챕터 음성(mp3)을 함께 골라 주세요. 같은 날짜가 있으면 바꿔 넣고 &lsquo;검수 전&rsquo;으로 돌아가요.</p>
      <label>하루 묶음 (JSON)<input className="input" type="file" name="pack" accept="application/json,.json" required disabled={busy} /></label>
      <label>음성 (mp3 여러 개 — 폴더의 mp3를 모두 고르세요: ch1~3 강의 · q1… 듣기 문제)<input className="input" type="file" name="audio" accept="audio/mpeg,.mp3" multiple disabled={busy} /></label>
      {status && <p className="muted" role="status">{status}</p>}
      {err && <p className="chip bad" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? "올리는 중…" : "올리기 (검수 전으로)"}</button>
    </form>
  );
}
