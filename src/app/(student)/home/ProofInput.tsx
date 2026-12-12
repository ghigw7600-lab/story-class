"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";

// 입금 사진 올리기 (2026-12-12) — 휴대폰 사진은 3~8MB라 Vercel 요청 한도(4.5MB)를 넘어 화면이 깨졌음.
// 고르는 순간 휴대폰 안에서 긴 변 1600px JPEG로 줄여(보통 200~500KB) 같은 input에 다시 넣는다. PDF는 그대로(3.5MB까지).
const MAX_SIDE = 1600;
const PDF_MAX = 3.5 * 1024 * 1024;

async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file; // HEIC 등 브라우저가 못 읽는 형식 → 원본 (서버에서 크기 확인)
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.82));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], (file.name.replace(/\.[^.]+$/, "") || "chek") + ".jpg", { type: "image/jpeg" });
}

export function ProofInput({ label, big, busy }: { label: string; big: string; busy: string }) {
  const [state, setState] = useState<"" | "busy" | "big">("");
  return (
    <label>
      {label}
      <input
        className="input" type="file" name="file" accept="image/*,application/pdf" required style={{ paddingTop: 8 }}
        onChange={async (e) => {
          const input = e.currentTarget; const f = input.files?.[0];
          if (!f) return;
          setState("busy");
          const out = await shrink(f);
          if (out !== f) { const dt = new DataTransfer(); dt.items.add(out); input.files = dt.files; }
          if (out.size > PDF_MAX) { input.value = ""; setState("big"); return; }
          setState("");
        }}
      />
      {state === "busy" ? <span className="muted" role="status">{busy}</span> : null}
      {state === "big" ? <span className="notice err" role="alert">{big}</span> : null}
    </label>
  );
}

export function SendButton({ label, sending }: { label: string; sending: string }) {
  const { pending } = useFormStatus();
  return <button className="btn primary big" disabled={pending}>{pending ? sending : label}</button>;
}
