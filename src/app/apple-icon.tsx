import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1f5a4e",
          borderRadius: 0,
        }}
      >
        {/* 펼친 책 + 빛 */}
        <svg width="112" height="112" viewBox="0 0 64 64" fill="none">
          <path d="M32 18v32" stroke="#f8f5ef" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 20c-6-4-14-4-22-2v30c8-2 16-2 22 2" stroke="#f8f5ef" strokeWidth="3" strokeLinejoin="round" />
          <path d="M32 20c6-4 14-4 22-2v30c-8-2-16-2-22 2" stroke="#f8f5ef" strokeWidth="3" strokeLinejoin="round" />
          <path d="M32 4v7M22 8l3 5M42 8l-3 5" stroke="#e2b765" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
    ),
    size,
  );
}
