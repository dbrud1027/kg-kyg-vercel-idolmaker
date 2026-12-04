"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { DEFAULT_QUESTIONS, type AnswerIndexes, type Question } from "@/lib/quiz";
import { isCancelled, useAuth } from "./AuthProvider";
import ResultView from "./ResultView";
import { Mic, Sparkle } from "./Stickers";
import type { DebutResult } from "./types";

type Screen =
  | { kind: "intro" }
  | { kind: "photo" }
  | { kind: "question"; index: number }
  | { kind: "name" }
  | { kind: "loading" }
  | { kind: "result"; result: DebutResult }
  | { kind: "error"; message: string };

/** 전체 단계 수 (사진 + 질문 n개 + 이름) */
const StepsContext = createContext({ total: DEFAULT_QUESTIONS.length + 2, questions: DEFAULT_QUESTIONS.length });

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
  const { authFetch } = useAuth();
  const [screen, setScreen] = useState<Screen>({ kind: "intro" });
  const [photo, setPhoto] = useState<string | null>(null);
  const [answers, setAnswers] = useState<AnswerIndexes>({});
  const [questions, setQuestions] = useState<Question[]>(DEFAULT_QUESTIONS);

  // 관리자가 편집한 질문이 있으면 그것으로 바꿔요
  useEffect(() => {
    fetch("/api/quiz", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.questions) && d.questions.length) setQuestions(d.questions);
      })
      .catch(() => {});
  }, []);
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
      const res = await authFetch("/api/debut", {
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

  const long = screen.kind === "result";

  return (
    <StepsContext.Provider value={{ total: questions.length + 2, questions: questions.length }}>
    <div className={`stage-bg flex flex-1 flex-col ${long ? "is-long" : ""}`}>
      {(() => {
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
            const q = questions[screen.index];
            return (
              <QuestionStep
                key={q.id}
                step={screen.index + 2}
                title={q.title}
                image={q.image}
                options={q.options.map((o) => o.label)}
                picked={answers[q.id]}
                onBack={() => go(screen.index === 0 ? { kind: "photo" } : { kind: "question", index: screen.index - 1 })}
                onPick={(idx) => {
                  setAnswers({ ...answers, [q.id]: idx });
                  window.setTimeout(
                    () =>
                      go(screen.index + 1 < questions.length ? { kind: "question", index: screen.index + 1 } : { kind: "name" }),
                    280,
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
                onBack={() => go({ kind: "question", index: questions.length - 1 })}
                onSubmit={submit}
              />
            );
          case "loading":
            return <Loading photo={photo} />;
          case "result":
            return <ResultView result={screen.result} name={name.trim()} onRestart={restart} />;
          case "error":
            return (
              <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center animate-pop">
                <Mic className="h-36 w-24 rotate-[-12deg] drop-shadow-[0_0_18px_rgba(155,108,255,0.7)]" />
                <h2 className="glow font-display text-3xl">앗, 데뷔가 미뤄졌어요</h2>
                <p className="whitespace-pre-line text-[15px] leading-relaxed text-white/85">{screen.message}</p>
                <div className="flex w-full flex-col gap-3">
                  <button className="cta rounded-full py-4 font-display text-xl" onClick={submit}>
                    다시 시도하기
                  </button>
                  <button className="text-sm font-bold text-white/80 underline underline-offset-4" onClick={restart}>
                    처음부터 다시 하기
                  </button>
                </div>
              </div>
            );
        }
      })()}
    </div>
    </StepsContext.Provider>
  );
}

/* ───────────────────────── 화면 조각들 ───────────────────────── */

/** 양끝에 반짝이 별이 달린 가로줄 (무대 장식) */
function SparkLine({ inset = 0 }: { inset?: number }) {
  return (
    <div className="relative flex items-center" style={{ marginInline: inset }} aria-hidden>
      <span className="text-[13px] leading-none text-white drop-shadow-[0_0_6px_#fff]">✦</span>
      <span className="h-[1.5px] flex-1 bg-white/85 shadow-[0_0_6px_rgba(255,255,255,0.8)]" />
      <span className="text-[13px] leading-none text-white drop-shadow-[0_0_6px_#fff]">✦</span>
    </div>
  );
}

function TopBar({ step, onBack }: { step?: number; onBack?: () => void }) {
  const { total } = useContext(StepsContext);
  return (
    <div className="sticky top-0 z-10 bg-gradient-to-b from-night/90 to-night/40 px-5 pb-3 pt-4 backdrop-blur-sm">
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
        <span className="glow font-display text-base tracking-wide">IDOL MAKER</span>
        <span className="w-10 text-right text-sm font-bold">{step ? `${step}/${total}` : ""}</span>
      </div>
      {step ? (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-gradient-to-r from-pink via-violet to-blue-soft shadow-[0_0_10px_rgba(255,122,200,0.9)] transition-[width] duration-500"
            style={{ width: `${(step / total) * 100}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

/** 시작하기를 누르면 뜨는 로그인 선택 팝업 */
function LoginModal({ onClose, onGuest, onGoogle }: { onClose: () => void; onGuest: () => void; onGoogle: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 px-4 pb-6 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-title"
        className="panel w-full max-w-[400px] p-6 text-center animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[11px] font-bold tracking-[0.3em] text-lilac">AUDITION ENTRY</p>
        <h2 id="login-title" className="glow mt-1 font-display text-[24px]">
          어떻게 입장할까요?
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-white/75">
          Google로 로그인하면 만든 포토카드를
          <br />
          <b className="text-white">나만의 보관함</b>에 최대 10장까지 모아 둘 수 있어요.
        </p>
        <button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setErr("");
            try {
              await onGoogle();
            } catch (e) {
              if (!isCancelled(e)) setErr("로그인하지 못했어요. 잠시 후 다시 시도해 주세요.");
            } finally {
              setBusy(false);
            }
          }}
          className="mt-5 flex w-full items-center justify-center gap-3 rounded-full bg-white py-3.5 font-bold text-ink shadow-[0_0_20px_rgba(255,255,255,0.35)] transition hover:bg-white/90 disabled:opacity-60"
        >
          <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
          </svg>
          {busy ? "로그인 중…" : "Google로 로그인"}
        </button>
        <button onClick={onGuest} className="stage-btn mt-3 flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-bold">
          <span aria-hidden>👤</span> 비회원으로 시작
        </button>
        <p className="mt-3 text-[11px] text-white/55">비회원은 결과를 볼 수 있지만 보관함에 저장되지 않아요.</p>
        {err && <p className="mt-2 text-[12px] font-bold text-pink">{err}</p>}
      </div>
    </div>
  );
}

/** 오른쪽 위 계정 표시 (로그인 회원) */
function AccountChip() {
  const { user, cardCount, maxCards, signOut } = useAuth();
  if (!user) return null;
  return (
    <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
      <Link href="/archive" className="flex items-center gap-1.5 rounded-full border border-white/40 bg-black/30 py-1 pl-1 pr-3 text-[12px] font-bold backdrop-blur hover:bg-black/50">
        {user.photoURL ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.photoURL} alt="" className="h-6 w-6 rounded-full" referrerPolicy="no-referrer" />
        ) : (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lilac text-ink">★</span>
        )}
        보관함 {cardCount}/{maxCards}
      </Link>
      <button onClick={() => signOut()} className="text-[11px] font-bold text-white/60 underline-offset-2 hover:text-white hover:underline">
        로그아웃
      </button>
    </div>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  const { user, loading, signIn } = useAuth();
  const [ask, setAsk] = useState(false);
  const start = () => (user ? onStart() : setAsk(true));
  return (
    <div className="relative flex flex-1 flex-col items-center overflow-hidden px-5 pb-8 pt-8">
      <AccountChip />
      {ask && (
        <LoginModal
          onClose={() => setAsk(false)}
          onGuest={() => {
            setAsk(false);
            onStart();
          }}
          onGoogle={async () => {
            const u = await signIn();
            if (u) {
              setAsk(false);
              onStart();
            }
          }}
        />
      )}
      {/* 움직이는 조명 */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="animate-sweep absolute left-[12%] top-0 h-[85%] w-28 bg-gradient-to-b from-blue-soft/50 to-transparent blur-[3px] [clip-path:polygon(44%_0,56%_0,100%_100%,0_100%)]" />
        <div
          className="animate-sweep absolute right-[12%] top-0 h-[85%] w-28 bg-gradient-to-b from-pink/45 to-transparent blur-[3px] [clip-path:polygon(44%_0,56%_0,100%_100%,0_100%)]"
          style={{ animationDelay: "-1.6s" }}
        />
      </div>

      <p className="relative text-[15px] font-bold tracking-wide text-white/95 glow-soft">내가 아이돌로 데뷔한다면?</p>
      <div className="relative mt-2 w-full">
        <SparkLine inset={40} />
      </div>
      <h1 className="relative z-10 mt-1 w-full">
        <Image
          src="/title-logo.png"
          alt="아이돌 메이커"
          width={1000}
          height={617}
          priority
          className="mx-auto h-auto w-[64%] drop-shadow-[0_0_20px_rgba(155,108,255,0.55)]"
        />
      </h1>

      {/* 역광 속 아이돌 실루엣 */}
      <div className="relative -mt-6 flex w-full flex-1 items-end justify-center">
        <div className="absolute bottom-10 left-1/2 h-[78%] w-[78%] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.75)_0%,rgba(201,180,255,0.55)_28%,rgba(110,90,255,0.25)_55%,transparent_72%)] blur-md" />
        <div className="absolute bottom-0 h-14 w-72 rounded-[50%] bg-white/30 blur-xl" />
        <Image
          src="/idol-silhouette.png"
          alt=""
          width={689}
          height={900}
          priority
          className="relative h-auto max-h-[46vh] w-auto max-w-[82%] [filter:drop-shadow(0_0_1.5px_#fff)_drop-shadow(0_0_10px_rgba(201,180,255,0.95))_drop-shadow(0_0_26px_rgba(155,108,255,0.8))]"
        />
        <Sparkle className="animate-twinkle absolute left-[12%] top-[18%] h-9 w-9" color="var(--butter)" />
        <Sparkle className="animate-twinkle absolute right-[10%] top-[30%] h-7 w-7" style={{ animationDelay: "-0.7s" }} />
        <Sparkle className="animate-twinkle absolute bottom-[22%] left-[18%] h-5 w-5" color="var(--pink)" style={{ animationDelay: "-1.2s" }} />
      </div>

      <button onClick={start} disabled={loading} className="cta relative z-10 -mt-2 w-full rounded-full py-4 font-display text-[24px]">
        데뷔하러 가기
      </button>
      <p className="relative mt-2.5 text-[12px] font-bold text-white/70">사진 1장 + 질문 몇 개 · 약 2분 소요</p>
      <div className="relative mt-4 flex items-center gap-4 text-[11px] font-bold">
        {user && (
          <Link href="/archive" className="text-white/80 underline-offset-2 hover:underline">
            🗂 내 포토카드 보관함
          </Link>
        )}
        <Link href="/admin" className="text-white/35 underline-offset-2 hover:text-white/70 hover:underline">
          관리자
        </Link>
      </div>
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
        <SparkLine inset={10} />
        <p className="mt-4 text-center text-[13px] font-bold tracking-[0.3em] text-lilac">AUDITION</p>
        <h2 className="glow mt-1 text-center font-display text-[27px] leading-tight">
          오디션 프로필 사진을
          <br />
          제출해 주세요
        </h2>
        <p className="mt-2 text-center text-[13px] text-white/75">이 얼굴 그대로 무대에 올라가요</p>

        <button
          onClick={() => input.current?.click()}
          className="relative mx-auto mt-5 flex aspect-[3/4] w-full max-w-[220px] items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-white/80 bg-white/10 backdrop-blur-sm shadow-[0_0_30px_rgba(110,140,255,0.45)]"
          aria-label="사진 선택하기"
        >
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="선택한 사진" className="h-full w-full object-cover" />
          ) : (
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-pink to-violet text-3xl shadow-[0_0_20px_rgba(255,122,200,0.7)]">
                📸
              </span>
              <span className="font-display text-xl">{busy ? "사진 준비 중…" : "눌러서 사진 올리기"}</span>
              <span className="text-xs text-white/60">JPG · PNG · WEBP</span>
            </div>
          )}
          {photo && (
            <span className="absolute bottom-3 right-3 rounded-full border border-white bg-black/50 px-3 py-1 text-xs font-bold">
              사진 바꾸기
            </span>
          )}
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
        {err && <p className="mt-3 text-center text-sm font-bold text-pink">{err}</p>}

        <ul className="mt-5 space-y-1 rounded-xl border border-white/25 bg-black/30 px-4 py-3 text-[12.5px] leading-relaxed text-white/85">
          <li>✦ 얼굴이 정면으로, 크게 나온 사진일수록 닮게 나와요</li>
          <li>✦ 혼자 나온 사진을 골라 주세요</li>
          <li>✦ 사진은 데뷔 사진을 만드는 데만 쓰고 저장하지 않아요</li>
        </ul>

        <div className="flex-1" />
        <button disabled={!photo || busy} onClick={onNext} className="cta mt-6 w-full rounded-full py-4 font-display text-xl">
          이 사진으로 오디션 보기
        </button>
      </div>
    </div>
  );
}

function QuestionStep({
  step,
  title,
  image,
  options,
  picked,
  onPick,
  onBack,
}: {
  step: number;
  title: string;
  image: string;
  options: string[];
  picked?: number;
  onPick: (idx: number) => void;
  onBack: () => void;
}) {
  const [chosen, setChosen] = useState<number | undefined>(undefined);
  const qNo = step - 1;
  const count = useContext(StepsContext).questions;
  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={step} onBack={onBack} />
      <div className="flex flex-1 flex-col px-5 pb-8 pt-6">
        <div className="animate-pop">
          <SparkLine inset={22} />
          <div className="mt-1.5">
            <SparkLine />
          </div>
          <p className="glow mt-7 text-center font-display text-[22px]">
            {qNo}/{count}
          </p>
          <h2 className="glow mt-3 whitespace-pre-line px-2 text-center font-display text-[25px] leading-snug">{title}</h2>
          <div className="mt-7">
            <SparkLine />
          </div>
          <div className="mt-1.5">
            <SparkLine inset={22} />
          </div>
        </div>

        {/* 질문 아래 빈 공간을 채우는 캐릭터 */}
        <div className="flex flex-1 items-center justify-center py-3">
          {image && (
          <div className="relative h-[150px] w-[170px]">
            <div className="absolute inset-x-3 bottom-0 h-7 rounded-[50%] bg-lilac/35 blur-lg" />
            <Image
              src={image}
              alt=""
              width={360}
              height={360}
              priority
              className="animate-floaty relative h-full w-full object-contain drop-shadow-[0_0_14px_rgba(201,180,255,0.6)]"
            />
          </div>
          )}
        </div>
        <div className="flex flex-col gap-2.5">
          {options.map((label, i) => (
            <button
              key={i}
              data-picked={chosen === i || (chosen === undefined && picked === i)}
              disabled={chosen !== undefined}
              onClick={() => {
                setChosen(i);
                onPick(i);
              }}
              className="stage-btn animate-pop min-h-[52px] rounded-full px-6 py-3 text-center text-[14.5px] font-bold leading-snug"
              style={{ animationDelay: `${0.05 * i + 0.1}s` }}
            >
              {label}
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
  const { total } = useContext(StepsContext);
  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={total} onBack={onBack} />
      <form
        className="flex flex-1 flex-col px-6 pb-8 pt-6 animate-pop"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onSubmit();
        }}
      >
        <SparkLine inset={22} />
        <p className="glow mt-6 text-center font-display text-[22px]">LAST</p>
        <h2 className="glow mt-3 text-center font-display text-[25px] leading-snug">
          데뷔 계약서에 사인할 시간!
          <br />
          나의 이름은?
        </h2>
        <p className="mt-2 text-center text-[13px] text-white/75">본명이나 닉네임을 적어 주세요. 활동명은 소속사가 지어 줄게요</p>

        <div className="relative mt-8 px-2">
          <label className="block text-center text-[11px] font-bold tracking-[0.3em] text-lilac" htmlFor="idol-name">
            ✦ SIGN HERE ✦
          </label>
          <input
            id="idol-name"
            value={name}
            onChange={(e) => onName(e.target.value.slice(0, 12))}
            placeholder="이름을 적어 주세요"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            name="idol-name"
            className="name-input glow-soft mt-3 w-full bg-transparent pb-2 text-center font-display text-[30px] text-white caret-pink outline-none placeholder:text-white/30 placeholder:[text-shadow:none]"
          />
          <div className="h-[2px] w-full rounded-full bg-gradient-to-r from-transparent via-white to-transparent shadow-[0_0_10px_rgba(201,180,255,0.9)]" />
          <p className="mt-2 text-center text-xs text-white/55">{name.length}/12</p>
        </div>

        <div className="flex flex-1 items-center justify-center py-3">
          <Image
            src="/q/q6.png"
            alt=""
            width={326}
            height={360}
            className="animate-floaty h-[130px] w-auto drop-shadow-[0_0_14px_rgba(201,180,255,0.6)]"
          />
        </div>
        <button type="submit" disabled={!ok} className="cta mt-8 w-full rounded-full py-4 font-display text-xl">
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
  "🪄 응원봉 디자인 중…",
  "✨ 엔딩 요정 표정 연습 중…",
];

function Loading({ photo }: { photo: string | null }) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setT((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  // 약 40초 기준으로 차오르다 95%에서 멈춰요
  const pct = Math.min(95, Math.round(100 * (1 - Math.exp(-t / 18))));
  const msg = LOADING_STEPS[Math.floor(t / 4) % LOADING_STEPS.length];

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      <p className="text-[13px] font-bold tracking-[0.35em] text-lilac">NOW LOADING</p>
      <h2 className="glow mt-2 font-display text-[30px]">데뷔 무대 준비 중</h2>

      <div className="relative mt-8 h-64 w-48">
        <div className="absolute inset-0 overflow-hidden rounded-2xl border-2 border-white p-1.5 shadow-[0_0_36px_rgba(155,108,255,0.8)]">
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" className="h-full w-full rounded-xl object-cover opacity-80 saturate-50" />
          )}
          <div className="animate-sweep absolute inset-x-0 -top-10 mx-auto h-[140%] w-24 bg-gradient-to-b from-white/80 to-transparent [clip-path:polygon(40%_0,60%_0,100%_100%,0_100%)]" />
        </div>
        <Sparkle className="animate-twinkle absolute -left-5 -top-4 h-10 w-10" color="var(--butter)" />
        <Sparkle className="animate-twinkle absolute -right-5 top-16 h-8 w-8" color="var(--pink)" style={{ animationDelay: "-0.6s" }} />
        <Sparkle className="animate-twinkle absolute -bottom-3 -left-3 h-7 w-7" style={{ animationDelay: "-1.1s" }} />
      </div>

      <p key={msg} className="mt-9 min-h-7 text-[17px] font-bold animate-pop">
        {msg}
      </p>
      <div className="mt-4 h-3 w-full max-w-[300px] overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full rounded-full bg-gradient-to-r from-pink via-violet to-blue-soft shadow-[0_0_10px_rgba(255,122,200,0.9)] transition-[width] duration-1000"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-2 text-sm font-bold">{pct}%</p>
      <p className="mt-6 text-[13px] leading-relaxed text-white/65">
        보통 30초~1분 정도 걸려요.
        <br />
        화면을 닫거나 새로고침하지 말아 주세요!
      </p>
    </div>
  );
}
