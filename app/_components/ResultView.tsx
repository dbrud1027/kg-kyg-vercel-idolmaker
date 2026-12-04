"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isCancelled, useAuth } from "./AuthProvider";
import { buildCardPayload } from "./cardSave";
import Celebration from "./Celebration";
import Discs from "./Discs";
import RankChart from "./RankChart";
import { drawShareCard } from "./shareCard";
import { FRAME_INSET, FRAME_SRC, pickFrame, type FrameId } from "./frames";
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

/** 몇 초마다 다음 속보로 넘어가는 뉴스 티커 */
function NewsTicker({ items }: { items: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (items.length < 2) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % items.length), 3200);
    return () => window.clearInterval(id);
  }, [items.length]);
  return (
    <div className="mt-4 overflow-hidden rounded-full border border-white/50 bg-black/40 shadow-[0_0_16px_rgba(255,122,200,0.35)]">
      <div className="flex items-center gap-2 py-2 pl-2 pr-4">
        <span className="shrink-0 animate-pulse rounded-full bg-pink px-2 py-0.5 text-[10px] font-black">속보</span>
        <div className="relative h-5 min-w-0 flex-1 overflow-hidden">
          <p key={i} className="ticker-in absolute inset-0 truncate text-[14px] font-bold">
            {items[i]}
          </p>
        </div>
        <span className="shrink-0 text-[10px] font-bold text-white/55">
          {i + 1}/{items.length}
        </span>
      </div>
    </div>
  );
}

/** 폴꾸 포토카드: 사진 위에 컬러별 데코 스티커 오버레이(GPT 생성 PNG)를 얹어요. 파츠가 사진 밖으로 튀어나가요. */
function Toploader({
  image,
  alt,
  color,
  frame,
  stageName,
  position,
}: {
  image: string;
  alt: string;
  color: string;
  frame: FrameId;
  stageName: string;
  position: string;
}) {
  return (
    <div className="relative mx-auto mt-4 w-full max-w-[400px] animate-pop">
      {/* 바깥 네온 */}
      <div
        className="absolute inset-x-[16%] inset-y-[14%] rounded-[24px] opacity-75 blur-2xl"
        style={{ background: `conic-gradient(from 0deg, ${color}, #ff7ac8, #9b6cff, #6f8cff, ${color})` }}
        aria-hidden
      />
      <div className="relative aspect-[2/3] w-full">
        {/* 포토카드 */}
        <div
          className="absolute overflow-hidden rounded-[14px] border-[5px] border-white bg-white shadow-[0_6px_22px_rgba(0,0,0,0.45)]"
          style={{ left: `${FRAME_INSET[frame].x}%`, right: `${FRAME_INSET[frame].x}%`, top: `${FRAME_INSET[frame].y}%`, bottom: `${FRAME_INSET[frame].y}%` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={alt} className="h-full w-full object-cover" />
          <div className="holo-sheen pointer-events-none absolute inset-0" aria-hidden />
        </div>
        {/* 데코 스티커 오버레이 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={FRAME_SRC[frame]}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-fill drop-shadow-[0_3px_5px_rgba(0,0,0,0.4)]"
        />
        <Sparkle className="animate-twinkle absolute -right-2 top-[8%] h-8 w-8" color="var(--butter)" />
        <Sparkle className="animate-twinkle absolute -left-2 top-[46%] h-6 w-6" style={{ animationDelay: "-0.7s" }} />
        <Sparkle className="animate-twinkle absolute bottom-[6%] -right-1 h-6 w-6" color="var(--pink)" style={{ animationDelay: "-1.3s" }} />
      </div>
      {/* 이름: 네온 텍스트 */}
      <div className="relative z-10 mt-1 text-center">
        <p className="glow-neon font-display text-[44px] leading-none tracking-wide" style={{ ["--neon" as string]: color }}>
          {stageName}
        </p>
        <p className="glow-soft mt-2 text-[14px] font-bold tracking-wide text-white/95">{position}</p>
      </div>
    </div>
  );
}

const AVATARS = [
  { emoji: "🐰", bg: "linear-gradient(135deg,#ffd3ea,#ff7ac8)" },
  { emoji: "🐻", bg: "linear-gradient(135deg,#fff0b3,#ffb86b)" },
  { emoji: "🐱", bg: "linear-gradient(135deg,#d6f7ff,#6f8cff)" },
  { emoji: "🦊", bg: "linear-gradient(135deg,#ffe0c2,#ff9b6b)" },
  { emoji: "🐶", bg: "linear-gradient(135deg,#e9e0ff,#9b6cff)" },
];
const VISIBLE = 4;

/** 실시간 팬 반응: 속보처럼 채팅이 하나씩 아래에서 올라와요 */
function FanFeed({ comments }: { comments: { nickname: string; text: string }[] }) {
  const [count, setCount] = useState(1);
  useEffect(() => {
    if (!comments.length) return;
    const id = window.setInterval(() => setCount((c) => c + 1), 2200);
    return () => window.clearInterval(id);
  }, [comments.length]);
  if (!comments.length) return null;

  // 지금까지 올라온 메시지 중 최근 VISIBLE 개만 보여 줘요 (목록은 계속 순환)
  const start = Math.max(0, count - VISIBLE);
  const items = Array.from({ length: count - start }, (_, k) => {
    const n = start + k;
    return { n, c: comments[n % comments.length] };
  });

  return (
    <div className="panel overflow-hidden px-3 pb-3 pt-2">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="flex items-center gap-1.5 text-[12px] font-bold text-white/80">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-red-500" /> LIVE 채팅
        </span>
        <span className="text-[11px] text-white/50">👀 {(12840 + count * 37).toLocaleString()}명 시청 중</span>
      </div>
      <div className="flex h-[300px] flex-col justify-end gap-2.5 overflow-hidden">
        {items.map(({ n, c }) => {
          const av = AVATARS[n % AVATARS.length];
          const mine = n % 2 === 1;
          return (
            <div key={n} className={`chat-in flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}>
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white text-lg shadow-[0_0_10px_rgba(255,255,255,0.35)]"
                style={{ background: av.bg }}
                aria-hidden
              >
                {av.emoji}
              </span>
              <div className={`flex max-w-[78%] flex-col ${mine ? "items-end" : "items-start"}`}>
                <p className="mb-0.5 px-1 text-[11px] font-bold text-white/60">@{c.nickname}</p>
                <div
                  className={`rounded-2xl px-3.5 py-2 text-left text-[14px] font-bold leading-snug text-ink shadow-[0_0_14px_rgba(201,180,255,0.45)] ${
                    mine ? "rounded-br-sm bg-lilac" : "rounded-bl-sm bg-white"
                  }`}
                >
                  {c.text}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 결과창의 보관함 저장 상태: 회원은 자동 저장, 비회원은 로그인 후 저장 */
function ArchiveSaver({ result, name }: { result: DebutResult; name: string }) {
  const { user, loading, cardCount, maxCards, signIn, authFetch, setCardCount } = useAuth();
  const [state, setState] = useState<"idle" | "saving" | "saved" | "full" | "error">("idle");
  const [msg, setMsg] = useState("");
  const tried = useRef(false);

  async function save() {
    setState("saving");
    try {
      const body = await buildCardPayload(result, name);
      const res = await authFetch("/api/cards", { method: "POST", body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setState("full");
        return;
      }
      if (!res.ok) throw new Error(d.error || "저장하지 못했어요.");
      setCardCount(d.count);
      setState("saved");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "저장하지 못했어요.");
      setState("error");
    }
  }

  // 로그인 회원이면 결과가 뜨자마자 한 번 자동 저장
  useEffect(() => {
    if (loading || !user || tried.current) return;
    tried.current = true;
    if (cardCount >= maxCards) {
      queueMicrotask(() => setState("full"));
      return;
    }
    queueMicrotask(() => void save());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, user]);

  async function loginAndSave() {
    try {
      const u = await signIn();
      if (!u) return;
      tried.current = true;
      await save();
    } catch (e) {
      if (!isCancelled(e)) {
        setMsg("로그인하지 못했어요. 잠시 후 다시 시도해 주세요.");
        setState("error");
      }
    }
  }

  const box = "mt-4 flex items-center gap-3 rounded-2xl border border-white/35 bg-white/10 px-4 py-3 text-[13px] backdrop-blur";
  if (loading) return null;
  if (!user)
    return (
      <div className={box}>
        <span className="text-xl">🗂</span>
        <p className="flex-1 font-bold leading-snug">Google로 로그인하면 이 포토카드를 내 보관함에 모아 둘 수 있어요</p>
        <button onClick={loginAndSave} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[12px] font-black text-ink">
          로그인하고 보관
        </button>
      </div>
    );
  return (
    <div className={box}>
      <span className="text-xl">{state === "saved" ? "✅" : state === "full" ? "📦" : state === "error" ? "⚠️" : "⏳"}</span>
      <p className="flex-1 font-bold leading-snug">
        {state === "saved" && `보관함에 저장했어요 (${cardCount}/${maxCards})`}
        {state === "full" && `보관함이 가득 찼어요 (${maxCards}/${maxCards}). 카드를 정리하면 저장할 수 있어요`}
        {state === "error" && msg}
        {(state === "saving" || state === "idle") && "보관함에 저장하는 중…"}
      </p>
      {state === "error" ? (
        <button onClick={save} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[12px] font-black text-ink">
          다시 저장
        </button>
      ) : (
        <Link href="/archive" className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[12px] font-black text-ink">
          {state === "full" ? "정리하기" : "보관함 보기"}
        </Link>
      )}
    </div>
  );
}

export default function ResultView({
  result,
  name,
  onRestart,
  mode = "live",
  savedAt,
  onDelete,
}: {
  result: DebutResult;
  name: string;
  onRestart: () => void;
  /** live: 방금 생성한 결과 / archive: 보관함에서 다시 보는 카드 */
  mode?: "live" | "archive";
  savedAt?: number;
  onDelete?: () => void;
}) {
  const archive = mode === "archive";
  const { profile: p, image, lightstick, moe, concept, solo } = result;
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2200);
  };

  const shareText = `나 아이돌로 데뷔했어! 🎤 ${solo ? `솔로 아티스트 '${p.actName}'` : `'${p.actName}'의 ${p.stageName}`} (${p.position.title})\n너도 데뷔해 봐 👉`;
  const fileName = `idolmaker_${p.actNameEn.replace(/[^a-zA-Z0-9]/g, "") || "debut"}.png`;

  async function makeCard() {
    return new File([await drawShareCard(p, image, name, solo, pickFrame(color, concept))], fileName, { type: "image/png" });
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
      {!archive && <Celebration accent={color} />}
      {/* 헤더 */}
      <div className="text-center animate-pop">
        <p className="inline-block rounded-full border border-white/60 bg-white/10 px-4 py-1 text-[13px] font-bold backdrop-blur">
          {archive && savedAt ? `🗂 ${new Date(savedAt).toLocaleDateString("ko-KR")} 보관한 포토카드` : `🎉 ${name}님, 데뷔 확정!`}
        </p>
        <p className="mt-4 text-[12px] font-bold tracking-[0.35em] text-lilac">{solo ? "SOLO ARTIST" : "NEW GROUP"}</p>
        <h1 className="glow mt-1 break-keep font-display text-[46px] leading-[1.02] tracking-tight">{p.actNameEn}</h1>
        <p className="mt-1 font-display text-lg text-white/85">{p.actName}</p>
      </div>

      <Toploader
        image={image}
        alt={`${p.stageName}의 데뷔 무대 사진`}
        color={color}
        frame={pickFrame(color, concept)}
        stageName={p.stageName}
        position={p.position.title}
      />

      <p className="glow-soft mt-5 break-keep text-center text-[15px] font-bold italic text-white/90">“{p.greeting}”</p>
      <NewsTicker items={p.headlines} />
      {!archive && <ArchiveSaver result={result} name={name} />}

      <div className="mt-8 flex flex-col gap-9">
        {/* 프로필 */}
        <section>
          <StageTitle en="PROFILE" ko="데뷔 프로필" />
          <div className="grid grid-cols-3 gap-2">
            {[
              ["소속사", p.agency],
              ["포지션", p.position.title],
              ["컨셉", p.concept.title],
            ].map(([k, v]) => (
              <div key={k} className="panel flex flex-col items-center justify-center px-2 py-3.5 text-center">
                <p className="text-[11px] font-bold text-lilac">{k}</p>
                <p className="mt-1 break-keep text-[14px] font-black leading-snug">{v}</p>
              </div>
            ))}
          </div>

          {/* 모에화 캐릭터 */}
          <div className="panel mt-2.5 flex items-center gap-4 overflow-hidden px-4 py-3">
            <div
              className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/80"
              style={{ background: `radial-gradient(circle at 50% 45%, #ffffff 0%, ${color}88 70%, ${color} 100%)` }}
            >
              {moe ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={moe} alt={`${p.moe.name} 캐릭터`} className="animate-floaty h-[86%] w-[86%] object-contain" style={{ ["--r" as string]: "0deg" }} />
              ) : (
                <span className="text-[54px]">{p.moe.emoji}</span>
              )}
            </div>
            <div>
              <p className="text-[11px] font-bold text-lilac">모에화 캐릭터</p>
              <p className="glow mt-0.5 font-display text-[24px] leading-tight">{p.moe.name}</p>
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
                  className="flex h-11 w-11 items-center justify-center rounded-full text-[24px] shadow-[0_0_12px_rgba(255,255,255,0.35)]"
                  style={{ background: ["var(--pink)", "var(--butter)", "var(--mint)"][i] }}
                >
                  {c.emoji}
                </span>
                <p className="mt-2 break-keep text-[12.5px] font-bold leading-snug">{c.text}</p>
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
        </section>

        {/* 팬 반응 */}
        <section>
          <StageTitle en="FAN TALK" ko="실시간 팬 반응" />
          <FanFeed comments={p.fanComments} />
        </section>
      </div>

      {/* 공유 */}
      <div className="panel mt-10 p-5 text-center">
        <p className="glow font-display text-xl">{archive ? "포토카드 저장·공유 📣" : "데뷔 소식 알리기 📣"}</p>
        <button onClick={archive ? onSaveCard : onShare} disabled={busy} className="cta mt-4 w-full rounded-full py-3.5 font-display text-lg">
          {busy ? "카드 만드는 중…" : archive ? "이미지로 다운로드" : "결과 공유하기"}
        </button>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button onClick={onSaveCard} disabled={busy} className="stage-btn rounded-full py-3 text-[13px] font-bold">
            🖼️ 카드 저장
          </button>
          <button onClick={onCopyLink} className="stage-btn rounded-full py-3 text-[13px] font-bold">
            🔗 링크 복사
          </button>
          <button onClick={onShareX} className="stage-btn rounded-full py-3 text-[13px] font-bold">
            𝕏 공유
          </button>
        </div>
      </div>

      {archive ? (
        <div className="mt-8 flex items-center justify-center gap-5">
          <button onClick={onRestart} className="text-sm font-bold text-white/85 underline underline-offset-4">
            ← 보관함으로
          </button>
          {onDelete && (
            <button onClick={onDelete} className="text-sm font-bold text-pink underline underline-offset-4">
              이 카드 삭제
            </button>
          )}
        </div>
      ) : (
        <button onClick={onRestart} className="mx-auto mt-8 text-sm font-bold text-white/85 underline underline-offset-4">
          다른 사진으로 다시 데뷔하기 ↺
        </button>
      )}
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
