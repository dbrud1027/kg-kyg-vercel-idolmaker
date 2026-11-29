"use client";

import { useState } from "react";
import Discs from "./Discs";
import RankChart from "./RankChart";
import { drawShareCard } from "./shareCard";
import { Lightstick, Sparkle } from "./Stickers";
import type { DebutResult } from "./types";

/** ✦ ─── 제목 ─── ✦ 무대 느낌 섹션 제목 */
export function StageTitle({ en, ko }: { en: string; ko: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/70" />
      <span className="text-[10px] text-white">✦</span>
      <div className="text-center">
        <p className="text-[10px] font-bold tracking-[0.3em] text-lilac">{en}</p>
        <h3 className="glow font-display text-[22px] leading-tight">{ko}</h3>
      </div>
      <span className="text-[10px] text-white">✦</span>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/70" />
    </div>
  );
}

export default function ResultView({
  result,
  name,
  onRestart,
}: {
  result: DebutResult;
  name: string;
  onRestart: () => void;
}) {
  const { profile: p, image, lightstick, concept, solo } = result;
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2200);
  };

  const shareText = `나 아이돌로 데뷔했어! 🎤 ${solo ? `솔로 아티스트 '${p.actName}'` : `'${p.actName}'의 ${p.stageName}`} (${p.position.title})\n너도 데뷔해 봐 👉`;
  const fileName = `idolmaker_${p.actNameEn.replace(/[^a-zA-Z0-9]/g, "") || "debut"}.png`;

  async function makeCard() {
    return new File([await drawShareCard(p, image, name, solo)], fileName, { type: "image/png" });
  }

  function download(file: File) {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function onSaveCard() {
    setBusy(true);
    try {
      download(await makeCard());
      flash("결과 카드를 저장했어요!");
    } catch {
      flash("저장에 실패했어요. 사진을 길게 눌러 저장해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function onShare() {
    setBusy(true);
    try {
      const file = await makeCard();
      const url = location.origin;
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${shareText} ${url}` });
      } else if (navigator.share) {
        await navigator.share({ title: "아이돌 메이커", text: shareText, url });
      } else {
        await navigator.clipboard.writeText(`${shareText} ${url}`);
        flash("공유 문구를 복사했어요! 원하는 곳에 붙여 넣어 주세요.");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) flash("공유에 실패했어요. 링크 복사를 이용해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function onCopyLink() {
    try {
      await navigator.clipboard.writeText(location.origin);
      flash("테스트 링크를 복사했어요!");
    } catch {
      flash(location.origin);
    }
  }

  function onShareX() {
    const u = new URL("https://twitter.com/intent/tweet");
    u.searchParams.set("text", shareText);
    u.searchParams.set("url", location.origin);
    window.open(u.toString(), "_blank", "noopener,noreferrer");
  }

  const color = p.fandom.colorHex;

  return (
    <div className="flex flex-1 flex-col px-5 pb-14 pt-8">
      {/* 헤더 */}
      <div className="text-center animate-pop">
        <p className="inline-block rounded-full border border-white/60 bg-white/10 px-4 py-1 text-[13px] font-bold backdrop-blur">
          🎉 {name}님, 데뷔 확정!
        </p>
        <p className="mt-4 text-[12px] font-bold tracking-[0.35em] text-lilac">{solo ? "SOLO ARTIST" : "NEW GROUP"}</p>
        <h1 className="glow mt-1 break-keep font-display text-[46px] leading-[1.02] tracking-tight">{p.actNameEn}</h1>
        <p className="mt-1 font-display text-lg text-white/85">{p.actName}</p>
      </div>

      {/* 무대 사진 */}
      <div className="relative mx-auto mt-5 w-full max-w-[350px] animate-pop">
        <div
          className="overflow-hidden rounded-[22px] border-2 border-white p-1.5"
          style={{ boxShadow: `0 0 0 4px ${color}55, 0 0 40px ${color}aa` }}
        >
          <div className="relative overflow-hidden rounded-[16px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={`${p.stageName}의 데뷔 무대 사진`} className="aspect-[2/3] w-full object-cover" />
            <span className="absolute left-3 top-3 rounded-full border border-white/70 bg-black/40 px-3 py-1 text-[11px] font-bold backdrop-blur">
              {p.agency}
            </span>
            <span className="absolute right-3 top-3 rounded-md bg-red-500 px-2 py-0.5 text-[10px] font-black tracking-wider">
              ● LIVE
            </span>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-4 pt-16">
              <p className="glow font-display text-[36px] leading-none">{p.stageName}</p>
              <p className="mt-1.5 text-[13px] font-bold text-white/90">
                {p.position.title}
              </p>
            </div>
          </div>
        </div>
        <Sparkle className="animate-twinkle absolute -right-3 -top-3 h-10 w-10" color="var(--butter)" />
        <Sparkle className="animate-twinkle absolute -left-3 bottom-24 h-7 w-7" style={{ animationDelay: "-0.9s" }} />
      </div>

      {/* 헤드라인 */}
      <div className="mt-6 overflow-hidden rounded-xl border border-white/40 bg-black/35">
        <div className="flex items-center gap-2 px-3 py-2">
          <span className="shrink-0 rounded bg-pink px-1.5 py-0.5 text-[10px] font-black">속보</span>
          <p className="truncate text-[14px] font-bold">{p.tagline}</p>
        </div>
      </div>
      <p className="glow-soft mt-3 break-keep text-center text-[14px] font-bold italic text-white/90">“{p.greeting}”</p>

      <div className="mt-8 flex flex-col gap-9">
        {/* 프로필 */}
        <section>
          <StageTitle en="PROFILE" ko="데뷔 프로필" />
          <div className="grid grid-cols-2 gap-2.5">
            <div className="panel flex flex-col items-center justify-center px-3 py-4 text-center">
              <p className="text-[11px] font-bold text-lilac">포지션</p>
              <p className="mt-1 break-keep text-[16px] font-black leading-snug">{p.position.title}</p>
            </div>
            <div className="panel flex flex-col items-center justify-center px-3 py-4 text-center">
              <p className="text-[11px] font-bold text-lilac">컨셉</p>
              <p className="mt-1 break-keep text-[16px] font-black leading-snug">{p.concept.title}</p>
            </div>
            <div className="panel col-span-2 flex items-center gap-4 px-4 py-3">
              <span
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-white text-[38px]"
                style={{ background: `radial-gradient(circle, #fff 0%, ${color} 140%)` }}
              >
                {p.moe.emoji}
              </span>
              <div>
                <p className="text-[11px] font-bold text-lilac">모에화 캐릭터</p>
                <p className="mt-0.5 font-display text-[22px] leading-tight">{p.moe.name}</p>
              </div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {Array.from(new Set([...p.concept.keywords, ...p.personality])).map((k) => (
              <span key={k} className="chip">
                #{k}
              </span>
            ))}
          </div>
        </section>

        {/* 입덕 포인트 */}
        <section>
          <StageTitle en="CHARM POINT" ko="입덕 포인트" />
          <div className="panel mb-3 flex items-center gap-3 px-4 py-3">
            <span className="text-2xl">🎯</span>
            <div>
              <p className="text-[11px] font-bold text-lilac">킬링파트</p>
              <p className="text-[15px] font-black">{p.position.killingPart}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {p.charmPoints.map((c, i) => (
              <div key={i} className="panel flex flex-col items-center px-2 py-3 text-center">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full font-display text-sm text-ink"
                  style={{ background: ["var(--pink)", "var(--butter)", "var(--mint)"][i] }}
                >
                  {i + 1}
                </span>
                <p className="mt-2 break-keep text-[12.5px] font-bold leading-snug">{c}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 디스코그래피 */}
        <section>
          <StageTitle en="DISCOGRAPHY" ko="최근 발매곡" />
          <div className="panel px-4 pb-4 pt-5">
            <Discs songs={p.songs} concept={concept} accent={color} />
            <p className="mt-3 text-center text-[11px] text-white/50">음반에 마우스를 올리면(모바일은 탭) 곡 소개가 나와요</p>
          </div>
        </section>

        {/* 인기 순위 */}
        <section>
          <StageTitle en="CHART" ko="인기 순위" />
          <div className="panel px-4 pb-3 pt-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[13px] font-bold">
                🏆 <span className="text-lilac">{p.ranking.chartName}</span> 주간 차트
              </p>
              <p className="text-[11px] text-white/55">데뷔 후 8주</p>
            </div>
            <div className="mt-2">
              <RankChart weekly={p.ranking.weekly} color={color} />
            </div>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {p.ranking.stats.map((s) => (
              <div key={s.label} className="panel px-2 py-3 text-center">
                <p className="glow font-display text-[19px] leading-tight">{s.value}</p>
                <p className="mt-1 text-[11px] font-bold text-white/70">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 라이벌 */}
        <section>
          <StageTitle en="RIVAL" ko="라이벌" />
          <div className="panel relative overflow-hidden px-4 py-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 text-center">
                <p className="text-[11px] font-bold text-lilac">우리</p>
                <p className="mt-1 break-keep font-display text-[20px] leading-tight">{p.actName}</p>
              </div>
              <span className="glow shrink-0 font-display text-[30px] italic text-butter">VS</span>
              <div className="flex-1 text-center">
                <p className="text-[11px] font-bold text-pink">라이벌</p>
                <p className="mt-1 break-keep font-display text-[20px] leading-tight">{p.rival.name}</p>
              </div>
            </div>
            <p className="mt-3 break-keep text-center text-[13px] text-white/80">⚡ {p.rival.line}</p>
          </div>
        </section>

        {/* 팬덤 */}
        <section>
          <StageTitle en="FANDOM" ko="팬덤 & 응원봉" />
          <div className="panel flex items-center gap-3 px-4 py-4">
            <div
              className="relative flex h-40 w-32 shrink-0 items-center justify-center"
              style={{ background: `radial-gradient(circle at 50% 40%, ${color}66, transparent 65%)` }}
            >
              {lightstick ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={lightstick} alt={`${p.fandom.name} 공식 응원봉`} className="h-full w-full object-contain drop-shadow-[0_0_14px_rgba(255,255,255,0.45)]" />
              ) : (
                <Lightstick className="h-32 w-14" color={color} />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-lilac">팬덤명</p>
              <p className="glow font-display text-[26px] leading-tight">{p.fandom.name}</p>
              <p className="mt-2 flex items-center gap-1.5 text-[13px] font-bold">
                <span className="inline-block h-4 w-4 rounded-full border-2 border-white" style={{ background: color }} />
                {p.fandom.colorName}
              </p>
              <p className="mt-1 text-[12px] text-white/70">{p.fandom.lightstick}</p>
            </div>
          </div>
          <div className="mt-2.5 rounded-2xl border border-white/30 bg-white/10 px-4 py-3">
            <p className="text-[11px] font-bold text-white/60">💬 팬 커뮤니티 베스트 댓글</p>
            <p className="mt-1 text-[14px] font-bold">{p.fanComment}</p>
          </div>
        </section>
      </div>

      {/* 공유 */}
      <div className="panel mt-10 p-5 text-center">
        <p className="glow font-display text-xl">데뷔 소식 알리기 📣</p>
        <button onClick={onShare} disabled={busy} className="cta mt-4 w-full rounded-full py-3.5 font-display text-lg">
          {busy ? "카드 만드는 중…" : "결과 공유하기"}
        </button>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button onClick={onSaveCard} disabled={busy} className="stage-btn rounded-lg py-3 text-[13px] font-bold">
            🖼️ 카드 저장
          </button>
          <button onClick={onCopyLink} className="stage-btn rounded-lg py-3 text-[13px] font-bold">
            🔗 링크 복사
          </button>
          <button onClick={onShareX} className="stage-btn rounded-lg py-3 text-[13px] font-bold">
            𝕏 공유
          </button>
        </div>
      </div>

      <button onClick={onRestart} className="mx-auto mt-8 text-sm font-bold text-white/85 underline underline-offset-4">
        다른 사진으로 다시 데뷔하기 ↺
      </button>
      <p className="mt-6 text-center text-[11px] leading-relaxed text-white/45">
        결과는 AI가 만든 재미용 가상 프로필이에요. 실제 아이돌·그룹·소속사와는 관련이 없어요.
      </p>

      {toast && (
        <div className="fixed inset-x-0 bottom-8 z-50 flex justify-center px-6">
          <p className="rounded-full border border-white/60 bg-[#141a5c] px-5 py-2.5 text-sm font-bold animate-pop">{toast}</p>
        </div>
      )}
    </div>
  );
}
