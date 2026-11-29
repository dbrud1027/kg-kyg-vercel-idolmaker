"use client";

import { useEffect, useRef, useState } from "react";
import { QUESTION_COUNT, questionsFor, type Answers } from "@/lib/quiz";
import ResultView from "./ResultView";
import { Heart, Lightstick, Mic, Sparkle, Star } from "./Stickers";
import type { DebutResult } from "./types";

type Screen =
  | { kind: "intro" }
  | { kind: "photo" }
  | { kind: "question"; index: number }
  | { kind: "name" }
  | { kind: "loading" }
  | { kind: "result"; result: DebutResult }
  | { kind: "error"; message: string };

const TOTAL_STEPS = QUESTION_COUNT + 2; // 사진 + 질문 5개 + 이름

/** 사진을 긴 변 1024px JPEG 로 줄여요 (업로드 용량·속도) */
async function resizePhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.9);
}

export default function IdolApp() {
  const [screen, setScreen] = useState<Screen>({ kind: "intro" });
  const [photo, setPhoto] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [name, setName] = useState("");

  const go = (s: Screen) => {
    setScreen(s);
    window.scrollTo({ top: 0 });
  };

  const restart = () => {
    setAnswers({});
    setName("");
    go({ kind: "photo" });
  };

  async function submit() {
    go({ kind: "loading" });
    try {
      const res = await fetch("/api/debut", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo, answers, name: name.trim() }),
      });
      const data = await res.json().catch(() => ({ error: "서버 응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요." }));
      if (!res.ok || data.error) throw new Error(data.error || "알 수 없는 오류가 났어요.");
      go({ kind: "result", result: data as DebutResult });
    } catch (e) {
      go({ kind: "error", message: e instanceof Error ? e.message : "알 수 없는 오류가 났어요." });
    }
  }

  switch (screen.kind) {
    case "intro":
      return <Intro onStart={() => go({ kind: "photo" })} />;
    case "photo":
      return (
        <PhotoStep
          photo={photo}
          onPhoto={setPhoto}
          onBack={() => go({ kind: "intro" })}
          onNext={() => go({ kind: "question", index: 0 })}
        />
      );
    case "question": {
      const qs = questionsFor(answers);
      const q = qs[screen.index];
      return (
        <QuestionStep
          key={q.id}
          step={screen.index + 2}
          number={screen.index + 1}
          title={q.title}
          options={q.options}
          picked={answers[q.id]}
          onBack={() => go(screen.index === 0 ? { kind: "photo" } : { kind: "question", index: screen.index - 1 })}
          onPick={(id) => {
            const next = { ...answers, [q.id]: id };
            // 데뷔 형태가 바뀌면 포지션 답을 지워요 (선택지가 달라서)
            if (q.id === "debut" && answers.debut !== id) delete next.position;
            setAnswers(next);
            window.setTimeout(
              () => go(screen.index + 1 < qs.length ? { kind: "question", index: screen.index + 1 } : { kind: "name" }),
              260,
            );
          }}
        />
      );
    }
    case "name":
      return (
        <NameStep
          name={name}
          onName={setName}
          onBack={() => go({ kind: "question", index: QUESTION_COUNT - 1 })}
          onSubmit={submit}
        />
      );
    case "loading":
      return <Loading photo={photo} />;
    case "result":
      return (
        <ResultView
          result={screen.result}
          name={name.trim()}
          solo={answers.debut === "solo"}
          onRestart={restart}
        />
      );
    case "error":
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center animate-pop">
          <div className="relative">
            <Mic className="sticker h-36 w-24 rotate-[-12deg]" />
            <span className="absolute -right-6 -top-2 text-4xl">💦</span>
          </div>
          <h2 className="font-display text-3xl">앗, 데뷔가 미뤄졌어요</h2>
          <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink/80">{screen.message}</p>
          <div className="flex w-full flex-col gap-3">
            <button className="cta py-4 font-display text-xl" onClick={submit}>
              다시 시도하기
            </button>
            <button className="text-sm font-bold underline underline-offset-4" onClick={restart}>
              처음부터 다시 하기
            </button>
          </div>
        </div>
      );
  }
}

/* ───────────────────────── 화면 조각들 ───────────────────────── */

function TopBar({ step, onBack }: { step?: number; onBack?: () => void }) {
  return (
    <div className="sticky top-0 z-10 bg-sky/85 px-5 pb-3 pt-4 backdrop-blur">
      <div className="flex items-center justify-between">
        {onBack ? (
          <button onClick={onBack} className="-ml-1 flex items-center gap-1 text-sm font-bold" aria-label="이전으로">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            이전
          </button>
        ) : (
          <span />
        )}
        <span className="font-display text-base tracking-wide">IDOL MAKER</span>
        <span className="w-10 text-right text-sm font-bold">{step ? `${step}/${TOTAL_STEPS}` : ""}</span>
      </div>
      {step ? (
        <div className="mt-3 h-3 overflow-hidden rounded-full border-[1.5px] border-ink bg-white">
          <div
            className="h-full rounded-full bg-lilac transition-[width] duration-500"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <div className="relative flex flex-1 flex-col items-center overflow-hidden px-6 pb-10 pt-10">
      <p className="rounded-full border-[1.5px] border-ink bg-white px-4 py-1 text-[13px] font-bold hard-shadow">
        연습생 오디션 접수 중 ✦
      </p>
      <h1 className="mt-6 text-center font-display text-[56px] leading-[1.05] tracking-tight">
        아이돌
        <br />
        메이커
      </h1>
      <p className="mt-3 text-center text-[17px] font-bold">내가 아이돌로 데뷔한다면?</p>

      {/* 일러스트 */}
      <div className="relative mt-6 h-[300px] w-full max-w-[320px]">
        <div className="absolute inset-x-6 bottom-0 top-6 rotate-[-3deg] rounded-[28px] border-2 border-ink bg-white hard-shadow" />
        <div className="absolute inset-x-6 bottom-0 top-6 rotate-[2deg] overflow-hidden rounded-[28px] border-2 border-ink bg-gradient-to-b from-[#2a2346] via-[#4b3b8f] to-[#c8b5ff]">
          {/* 조명 */}
          <div className="animate-sweep absolute left-[22%] top-0 h-[120%] w-16 bg-gradient-to-b from-white/70 to-transparent blur-[2px] [clip-path:polygon(40%_0,60%_0,100%_100%,0_100%)]" />
          <div
            className="animate-sweep absolute right-[18%] top-0 h-[120%] w-16 bg-gradient-to-b from-pink/70 to-transparent blur-[2px] [clip-path:polygon(40%_0,60%_0,100%_100%,0_100%)]"
            style={{ animationDelay: "-1.1s" }}
          />
          {/* 응원봉 물결 */}
          <div className="absolute inset-x-0 bottom-0 flex justify-around px-2 pb-3">
            {Array.from({ length: 9 }).map((_, i) => (
              <span
                key={i}
                className="animate-twinkle block h-3 w-3 rounded-full bg-mint shadow-[0_0_10px_4px_rgba(140,232,212,0.8)]"
                style={{ animationDelay: `${i * 0.18}s` }}
              />
            ))}
          </div>
          <p className="absolute bottom-9 left-0 right-0 text-center font-display text-xl tracking-[0.3em] text-white/90">
            D-DAY
          </p>
        </div>
        <Mic className="sticker animate-floaty absolute left-1/2 top-8 h-52 w-32 -translate-x-1/2" style={{ ["--r" as string]: "-8deg" }} />
        <Star className="sticker animate-floaty absolute -left-1 top-2 h-16 w-16" style={{ ["--r" as string]: "-14deg", animationDelay: "-0.6s" }} />
        <Heart className="sticker animate-floaty absolute -right-1 top-24 h-14 w-14" style={{ ["--r" as string]: "12deg", animationDelay: "-1.2s" }} />
        <Lightstick className="sticker animate-floaty absolute -left-2 bottom-4 h-28 w-12" style={{ ["--r" as string]: "-18deg", animationDelay: "-1.7s" }} />
        <Sparkle className="sticker animate-twinkle absolute right-6 bottom-10 h-10 w-10" color="var(--butter)" />
        <Sparkle className="sticker animate-twinkle absolute right-16 top-0 h-7 w-7" style={{ animationDelay: "-0.8s" }} />
      </div>

      <p className="mt-8 text-center text-[14px] leading-relaxed text-ink/75">
        사진 한 장과 질문 5개면 충분해요.
        <br />
        그룹명 · 포지션 · 입덕 포인트 · 데뷔 무대 사진까지!
      </p>

      <button onClick={onStart} className="cta relative mt-6 w-full py-4">
        <span className="absolute -left-3 -top-4 flex h-12 w-12 rotate-[-14deg] items-center justify-center">
          <Star className="absolute inset-0 h-full w-full" color="var(--lilac-deep)" />
          <span className="relative text-[10px] font-black leading-none text-white">GO!</span>
        </span>
        <span className="block font-display text-[26px] leading-tight">데뷔하러 가기</span>
        <span className="block text-[13px] font-bold">약 2분 소요 · 강아지·고양이도 데뷔 가능 🐶</span>
      </button>
    </div>
  );
}

function PhotoStep({
  photo,
  onPhoto,
  onBack,
  onNext,
}: {
  photo: string | null;
  onPhoto: (p: string | null) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setErr("");
    if (!file.type.startsWith("image/")) {
      setErr("이미지 파일만 올릴 수 있어요.");
      return;
    }
    setBusy(true);
    try {
      onPhoto(await resizePhoto(file));
    } catch {
      setErr("이 사진은 열 수 없어요. JPG나 PNG 사진으로 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={1} onBack={onBack} />
      <div className="flex flex-1 flex-col px-6 pb-8 pt-4 animate-pop">
        <p className="font-display text-2xl text-lilac-deep">STEP 1</p>
        <h2 className="mt-1 font-display text-[28px] leading-tight">
          오디션 프로필 사진을
          <br />
          제출해 주세요
        </h2>
        <p className="mt-2 text-sm text-ink/70">이 얼굴 그대로 무대에 올라가요. 반려동물도 OK!</p>

        <button
          onClick={() => input.current?.click()}
          className="relative mx-auto mt-5 flex aspect-[3/4] w-full max-w-[230px] items-center justify-center overflow-hidden rounded-[24px] border-2 border-dashed border-ink bg-white/80 hard-shadow"
          aria-label="사진 선택하기"
        >
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="선택한 사진" className="h-full w-full object-cover" />
          ) : (
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-ink bg-butter text-3xl">
                📸
              </span>
              <span className="font-display text-xl">{busy ? "사진 준비 중…" : "눌러서 사진 올리기"}</span>
              <span className="text-xs text-ink/60">JPG · PNG · WEBP</span>
            </div>
          )}
          {photo && (
            <span className="absolute bottom-3 right-3 rounded-full border-[1.5px] border-ink bg-white px-3 py-1 text-xs font-bold">
              사진 바꾸기
            </span>
          )}
          <Sparkle className="sticker absolute left-3 top-3 h-8 w-8" color="var(--butter)" />
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {err && <p className="mt-3 text-center text-sm font-bold text-red-600">{err}</p>}

        <ul className="mt-6 space-y-1.5 rounded-2xl border-[1.5px] border-ink bg-white px-4 py-3 text-[13px] leading-relaxed">
          <li>✅ 얼굴이 정면으로, 크게 나온 사진일수록 닮게 나와요</li>
          <li>✅ 혼자 나온 사진을 골라 주세요</li>
          <li>🔒 사진은 데뷔 사진을 만드는 데만 쓰고 저장하지 않아요</li>
        </ul>

        <div className="flex-1" />
        <button disabled={!photo || busy} onClick={onNext} className="cta mt-6 w-full py-4 font-display text-xl">
          이 사진으로 오디션 보기
        </button>
      </div>
    </div>
  );
}

function QuestionStep({
  step,
  number,
  title,
  options,
  picked,
  onPick,
  onBack,
}: {
  step: number;
  number: number;
  title: string;
  options: { id: string; emoji: string; label: string }[];
  picked?: string;
  onPick: (id: string) => void;
  onBack: () => void;
}) {
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={step} onBack={onBack} />
      <div className="flex flex-1 flex-col px-6 pb-10 pt-6 animate-pop">
        <p className="text-center font-display text-[44px] leading-none">
          Q<span className="text-lilac-deep">.</span>
          {number}
        </p>
        <h2 className="mt-5 whitespace-pre-line text-center font-display text-[24px] leading-snug">{title}</h2>
        <div className="mt-8 flex flex-col gap-3.5">
          {options.map((o) => (
            <button
              key={o.id}
              data-picked={chosen === o.id || (!chosen && picked === o.id)}
              disabled={!!chosen}
              onClick={() => {
                setChosen(o.id);
                onPick(o.id);
              }}
              className="answer-btn flex items-center gap-3 rounded-xl px-4 py-4 text-left text-[15px] font-bold leading-snug"
            >
              <span className="text-2xl">{o.emoji}</span>
              <span>{o.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function NameStep({
  name,
  onName,
  onBack,
  onSubmit,
}: {
  name: string;
  onName: (n: string) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const ok = name.trim().length > 0;
  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={TOTAL_STEPS} onBack={onBack} />
      <form
        className="flex flex-1 flex-col px-6 pb-8 pt-6 animate-pop"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onSubmit();
        }}
      >
        <p className="text-center font-display text-[44px] leading-none">
          LAST<span className="text-lilac-deep">!</span>
        </p>
        <h2 className="mt-5 text-center font-display text-[24px] leading-snug">
          데뷔 계약서에 사인할 시간!
          <br />
          나의 이름은?
        </h2>
        <p className="mt-2 text-center text-sm text-ink/70">본명이나 닉네임을 적어 주세요. 활동명은 소속사가 지어 줄게요 😉</p>

        <div className="relative mt-8 rounded-2xl border-2 border-ink bg-white p-5 hard-shadow">
          <p className="text-xs font-bold tracking-widest text-ink/50">EXCLUSIVE CONTRACT</p>
          <label className="mt-3 block text-sm font-bold" htmlFor="name">
            성명 (서명)
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => onName(e.target.value.slice(0, 12))}
            placeholder="예) 김하늘"
            autoComplete="nickname"
            autoFocus
            className="mt-2 w-full border-b-2 border-ink bg-transparent pb-2 font-display text-[28px] outline-none placeholder:text-ink/25"
          />
          <p className="mt-2 text-right text-xs text-ink/50">{name.length}/12</p>
          <Star className="sticker absolute -right-4 -top-5 h-12 w-12 rotate-12" color="var(--pink)" />
        </div>

        <div className="flex-1" />
        <button type="submit" disabled={!ok} className="cta mt-8 w-full py-4 font-display text-xl">
          데뷔하기 🎤
        </button>
      </form>
    </div>
  );
}

const LOADING_STEPS = [
  "💄 메이크업 받는 중…",
  "👗 무대 의상 피팅 중…",
  "💇 헤어 스타일링 중…",
  "💡 조명 감독님이 조명 세팅 중…",
  "🎶 타이틀곡 녹음 중…",
  "📝 소속사가 그룹명 회의 중…",
  "📸 데뷔 티저 촬영 중…",
  "✨ 엔딩 요정 표정 연습 중…",
];

function Loading({ photo }: { photo: string | null }) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setT((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  // 약 90초 기준으로 천천히 차오르다 95%에서 멈춰요
  const pct = Math.min(95, Math.round(100 * (1 - Math.exp(-t / 40))));
  const msg = LOADING_STEPS[Math.floor(t / 6) % LOADING_STEPS.length];

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
      <p className="font-display text-lg tracking-[0.25em] text-lilac-deep">NOW LOADING</p>
      <h2 className="mt-2 font-display text-[30px]">데뷔 준비 중</h2>

      <div className="relative mt-10 h-64 w-48">
        <div className="absolute inset-0 rotate-[-4deg] overflow-hidden rounded-[22px] border-2 border-ink bg-white p-2 hard-shadow">
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" className="h-full w-full rounded-[14px] object-cover opacity-90 saturate-50" />
          )}
          <div className="animate-sweep absolute inset-x-0 -top-10 mx-auto h-[140%] w-24 bg-gradient-to-b from-white/80 to-transparent [clip-path:polygon(40%_0,60%_0,100%_100%,0_100%)]" />
        </div>
        <Star className="sticker animate-twinkle absolute -left-5 -top-4 h-12 w-12" />
        <Heart className="sticker animate-floaty absolute -right-6 top-16 h-11 w-11" />
        <Sparkle className="sticker animate-twinkle absolute -bottom-3 -left-3 h-9 w-9" color="var(--mint)" style={{ animationDelay: "-0.7s" }} />
      </div>

      <p key={msg} className="mt-10 min-h-7 text-[17px] font-bold animate-pop">
        {msg}
      </p>
      <div className="mt-4 h-4 w-full max-w-[300px] overflow-hidden rounded-full border-2 border-ink bg-white">
        <div className="h-full bg-pink transition-[width] duration-1000" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-sm font-bold">{pct}%</p>
      <p className="mt-6 text-[13px] leading-relaxed text-ink/60">
        데뷔 사진은 최대 2분 정도 걸려요.
        <br />
        화면을 닫거나 새로고침하지 말아 주세요!
      </p>
    </div>
  );
}
