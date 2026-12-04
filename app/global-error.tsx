"use client";

import { useEffect } from "react";

/** 새 버전이 배포된 직후, 예전 화면이 없어진 JS 파일을 찾을 때 생기는 오류인지 */
function isStaleBuild(error: unknown) {
  const e = error as { name?: string; message?: string } | null;
  const text = `${e?.name ?? ""} ${e?.message ?? ""}`;
  return /ChunkLoadError|Failed to load chunk|Loading chunk|Failed to fetch dynamically imported module/i.test(text);
}

const KEY = "idolmaker:reloaded-at";

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const stale = isStaleBuild(error);

  // 새 버전 때문이면 한 번만 자동으로 새로 고침 (무한 새로 고침 방지: 30초에 한 번)
  useEffect(() => {
    if (!stale) return;
    try {
      const last = Number(sessionStorage.getItem(KEY) || 0);
      if (Date.now() - last < 30_000) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      /* 저장소를 못 써도 새로 고침은 해요 */
    }
    window.location.reload();
  }, [stale]);

  return (
    <html lang="ko">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 50% 30%, #1b2380 0%, #070a2b 70%)",
          color: "#fff",
          fontFamily: '"Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
          textAlign: "center",
          padding: 24,
        }}
      >
        <title>아이돌 메이커</title>
        <div style={{ maxWidth: 360 }}>
          <p style={{ fontSize: 40, margin: 0 }}>🎤</p>
          <p style={{ fontSize: 18, fontWeight: 800, margin: "12px 0 6px" }}>
            {stale ? "새 버전으로 바꾸는 중이에요" : "잠깐 문제가 생겼어요"}
          </p>
          <p style={{ fontSize: 13, opacity: 0.7, margin: 0 }}>
            {stale ? "잠시만 기다려 주세요. 자동으로 새로 고침돼요." : "다시 시도하거나 처음 화면으로 돌아가 주세요."}
          </p>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 20 }}>
            <button
              onClick={() => (stale ? window.location.reload() : retry())}
              style={{ border: "2px solid #fff", borderRadius: 999, padding: "10px 18px", fontWeight: 800, color: "#fff", background: "linear-gradient(90deg,#ff7ac8,#9b6cff,#4e7bff)", cursor: "pointer" }}
            >
              다시 시도
            </button>
            {/* 전체 새로 고침으로 이동해요 (배포 직후 오래된 화면 조각 오류 방지) */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ border: "1px solid rgba(255,255,255,.5)", borderRadius: 999, padding: "10px 18px", fontWeight: 700, color: "#fff", textDecoration: "none" }}>
              처음으로
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
