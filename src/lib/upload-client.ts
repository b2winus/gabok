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

/** 사진을 긴 변 1600px 이하 JPEG로 줄임 (GIF·작은 사진은 그대로). 폰 사진 4~8MB → 보통 300~600KB */
async function shrink(f: File): Promise<Blob> {
  if (f.type === "image/gif") return f;
  try {
    const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
    const max = 1600;
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (scale === 1 && f.size < 800_000 && f.type !== "image/heic") return f;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    return await new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("사진을 줄이지 못했어요."))), "image/jpeg", 0.85));
  } catch {
    return f;
  }
}

/** 공지·소식 사진 올리기 → 공개 주소 목록 */
export async function uploadImages(files: File[], onProgress?: (i: number) => void): Promise<string[]> {
  const supabase = createClient();
  const urls: string[] = [];
  for (const [i, f] of files.entries()) {
    onProgress?.(i);
    const blob = await shrink(f);
    const type = blob.type || f.type;
    const res = await fetch("/api/image-upload-url", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type }),
    });
    const j = await res.json();
    if (!res.ok) throw new Error(j.error);
    const { error } = await supabase.storage.from("post-images").uploadToSignedUrl(j.path, j.token, blob, { contentType: type });
    if (error) throw new Error(error.message);
    urls.push(j.url);
  }
  return urls;
}

/** 배움터 PDF 올리기 → 앱 주소·이름·크기 목록 */
export async function uploadPdfs(
  files: File[],
  onProgress?: (i: number) => void,
): Promise<{ url: string; name: string; size: number }[]> {
  const supabase = createClient();
  const out: { url: string; name: string; size: number }[] = [];
  for (const [i, f] of files.entries()) {
    onProgress?.(i);
    const name = /\.pdf$/i.test(f.name) ? f.name : `${f.name || "자료"}.pdf`;
    const res = await fetch("/api/file-upload-url", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, size: f.size }),
    });
    const j = await res.json();
    if (!res.ok) throw new Error(j.error);
    const { error } = await supabase.storage.from("lesson-files").uploadToSignedUrl(j.path, j.token, f, { contentType: "application/pdf" });
    if (error) throw new Error(error.message.includes("size") ? "50MB보다 큰 파일은 올릴 수 없어요." : error.message);
    out.push({ url: j.url, name, size: f.size });
  }
  return out;
}
