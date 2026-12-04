"use client";

import { useCallback, useEffect, useState } from "react";
import { isCancelled, useAuth } from "../_components/AuthProvider";
import ResultView from "../_components/ResultView";
import { Sparkle } from "../_components/Stickers";
import type { ConceptId, DebutResult, PublicProfile } from "../_components/types";

type CardSummary = {
  id: string;
  createdAt: number;
  name: string;
  actName: string;
  actNameEn: string;
  stageName: string;
  positionTitle: string;
  colorHex: string;
  thumb: string;
};

type CardDetail = {
  id: string;
  createdAt: number;
  name: string;
  concept: ConceptId;
  solo: boolean;
  profile: PublicProfile;
  image: string;
  lightstick: string | null;
  moe: string | null;
};

export default function ArchiveApp() {
  const { user, loading, maxCards, signIn, authFetch, setCardCount } = useAuth();
  const [cards, setCards] = useState<CardSummary[] | null>(null);
  const [err, setErr] = useState("");
  const [detail, setDetail] = useState<CardDetail | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await authFetch("/api/cards");
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "보관함을 불러오지 못했어요.");
      setCards(d.cards);
      setCardCount(d.cards.length);
      setErr("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "보관함을 불러오지 못했어요.");
    }
  }, [authFetch, setCardCount]);

  useEffect(() => {
    if (!loading && user) queueMicrotask(() => void load());
  }, [loading, user, load]);

  async function open(id: string) {
    setOpening(id);
    try {
      const res = await authFetch(`/api/cards/${id}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "카드를 열지 못했어요.");
      setDetail(d.card);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "카드를 열지 못했어요.");
    } finally {
      setOpening(null);
    }
  }

  async function remove(id: string) {
    if (!confirm("이 포토카드를 보관함에서 삭제할까요? 되돌릴 수 없어요.")) return;
    const res = await authFetch(`/api/cards/${id}`, { method: "DELETE" });
    if (res.ok) {
      setDetail(null);
      await load();
    } else setErr("삭제하지 못했어요.");
  }

  // 상세: 결과창을 그대로 다시 보여줘요
  if (detail) {
    const result: DebutResult = {
      profile: detail.profile,
      image: detail.image,
      lightstick: detail.lightstick,
      moe: detail.moe,
      concept: detail.concept,
      solo: detail.solo,
    };
    return (
      <div className="stage-bg is-long flex flex-1 flex-col">
        <ResultView
          result={result}
          name={detail.name}
          mode="archive"
          savedAt={detail.createdAt}
          onRestart={() => {
            setDetail(null);
            window.scrollTo({ top: 0 });
          }}
          onDelete={() => remove(detail.id)}
        />
      </div>
    );
  }

  return (
    <div className="stage-bg is-long flex flex-1 flex-col">
      <div className="sticky top-0 z-10 flex items-center justify-between bg-gradient-to-b from-night/95 to-night/50 px-5 py-4 backdrop-blur-sm">
        {/* 전체 새로 고침으로 이동해요 (배포 직후 오래된 화면 조각 오류 방지) */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="text-sm font-bold">
          ← 처음으로
        </a>
        <span className="glow font-display text-base">MY PHOTOCARDS</span>
        <span className="w-14 text-right text-sm font-bold">{cards ? `${cards.length}/${maxCards}` : ""}</span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-12 pt-4">
        <p className="text-center text-[11px] font-bold tracking-[0.3em] text-lilac">ARCHIVE</p>
        <h1 className="glow mt-1 text-center font-display text-[28px]">나만의 포토카드 보관함</h1>

        {loading && <p className="mt-16 text-center text-white/60">불러오는 중…</p>}

        {!loading && !user && (
          <div className="panel mt-10 p-6 text-center">
            <p className="text-3xl">🔒</p>
            <p className="mt-3 font-bold">Google로 로그인한 회원만 보관함을 쓸 수 있어요</p>
            <p className="mt-1 text-[13px] text-white/70">로그인하고 테스트하면 결과가 자동으로 여기에 모여요.</p>
            <button
              onClick={() => signIn().catch((e) => !isCancelled(e) && setErr("로그인하지 못했어요."))}
              className="mt-5 w-full rounded-full bg-white py-3 font-bold text-ink"
            >
              Google로 로그인
            </button>
          </div>
        )}

        {err && <p className="mt-4 text-center text-sm font-bold text-pink">{err}</p>}

        {user && cards && (
          <>
            <p className="mt-2 text-center text-[12px] leading-relaxed text-white/60">
              {cards.length ? "카드를 누르면 결과를 다시 볼 수 있어요" : "테스트를 하면 결과가 여기에 차곡차곡 모여요"}
              <br />
              최대 {maxCards}장 · 가득 차면 가장 오래된 카드부터 빠져요
            </p>
            <ul className="mt-5 grid grid-cols-2 gap-3.5">
              {cards.map((c, i) => (
                <li key={c.id} className="animate-pop" style={{ animationDelay: `${i * 0.04}s` }}>
                  <button
                    onClick={() => open(c.id)}
                    disabled={!!opening}
                    className="group block w-full text-left"
                    aria-label={`${c.actName} ${c.stageName} 포토카드 열기`}
                  >
                    <div
                      className="relative aspect-[2/3] overflow-hidden rounded-[14px] border-[3px] border-white bg-night transition group-hover:-translate-y-1"
                      style={{ boxShadow: `0 0 18px ${c.colorHex}99` }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.thumb} alt="" className="h-full w-full object-cover" />
                      <div className="holo-sheen pointer-events-none absolute inset-0" aria-hidden />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-2.5 pb-2 pt-8">
                        <p className="glow font-display text-[18px] leading-none">{c.stageName}</p>
                        <p className="mt-1 truncate text-[10.5px] font-bold text-white/85">{c.actNameEn}</p>
                      </div>
                      {opening === c.id && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-[12px] font-bold">여는 중…</div>
                      )}
                      {i === 0 && <Sparkle className="animate-twinkle absolute right-1.5 top-1.5 h-6 w-6" color="var(--butter)" />}
                    </div>
                    <p className="mt-1.5 truncate text-[11.5px] font-bold">{c.positionTitle}</p>
                    <p className="text-[10.5px] text-white/55">{new Date(c.createdAt).toLocaleDateString("ko-KR")}</p>
                  </button>
                </li>
              ))}
              {Array.from({ length: Math.max(0, maxCards - cards.length) }, (_, k) => {
                const slot = cards.length + k + 1;
                const first = k === 0;
                const box = (
                  <div
                    className={`flex aspect-[2/3] flex-col items-center justify-center gap-1.5 rounded-[14px] border-2 border-dashed ${
                      first ? "border-white/55 bg-white/[0.08]" : "border-white/20 bg-white/[0.03]"
                    }`}
                  >
                    <span className={`font-display text-[26px] leading-none ${first ? "text-white/80" : "text-white/25"}`}>+</span>
                    <span className={`text-[11px] font-bold ${first ? "text-white/75" : "text-white/25"}`}>
                      {first ? "데뷔하러 가기" : `No.${String(slot).padStart(2, "0")}`}
                    </span>
                  </div>
                );
                return (
                  <li key={`empty-${slot}`} aria-hidden={!first}>
                    {first ? (
                      // eslint-disable-next-line @next/next/no-html-link-for-pages -- 전체 새로 고침으로 이동
                      <a href="/" className="block transition hover:-translate-y-1" aria-label="새 포토카드 만들러 가기">
                        {box}
                      </a>
                    ) : (
                      box
                    )}
                    <p className="mt-1.5 text-[11.5px] font-bold text-transparent select-none">.</p>
                    <p className="text-[10.5px] text-transparent select-none">.</p>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
