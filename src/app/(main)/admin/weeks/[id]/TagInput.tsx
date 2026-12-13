"use client";

import { useState } from "react";
import { parseTags } from "@/lib/types";

export default function TagInput({ tags, onChange }: { tags: string[]; onChange: (t: string[]) => void }) {
  const [raw, setRaw] = useState(tags.map((t) => `#${t}`).join(" "));
  return (
    <input
      className="input"
      placeholder="태그: #수련회 #모집 (띄어쓰기로 구분)"
      value={raw}
      onChange={(e) => {
        setRaw(e.target.value);
        onChange(parseTags(e.target.value));
      }}
      onBlur={() => setRaw(parseTags(raw).map((t) => `#${t}`).join(" "))}
    />
  );
}
