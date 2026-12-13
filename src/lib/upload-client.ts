"use client";

import { createClient } from "@/lib/supabase/client";

export type UploadedFile = { path: string; name: string; mime: string };

/** 브라우저에서 Supabase Storage로 바로 올리기 (Vercel 용량 제한 회피) */
export async function uploadFiles(files: File[], onProgress?: (i: number) => void): Promise<UploadedFile[]> {
  const supabase = createClient();
  const out: UploadedFile[] = [];
  for (const [i, f] of files.entries()) {
    onProgress?.(i);
    const res = await fetch("/api/upload-url", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: f.name }),
    });
    const j = await res.json();
    if (!res.ok) throw new Error(j.error);
    const { error } = await supabase.storage.from("bulletins").uploadToSignedUrl(j.path, j.token, f, {
      contentType: f.type || "application/octet-stream",
    });
    if (error) throw new Error(error.message);
    out.push({ path: j.path, name: f.name, mime: f.type });
  }
  return out;
}
