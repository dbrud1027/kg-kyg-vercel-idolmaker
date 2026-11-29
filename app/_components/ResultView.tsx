"use client";

import { useState } from "react";
import { drawShareCard } from "./shareCard";
import { Heart, Lightstick, Sparkle, Star } from "./Stickers";
import type { DebutResult } from "./types";

function Section({
  label,
  title,
  children,
  accent = "var(--lilac)",
}: {
  label: string;
  title: string;
  children: React.ReactNode;
  accent?: string;
}) {
  return (
    <section className="rounded-2xl border-2 border-ink bg-white p-5 hard-shadow">
      <div className="flex items-center gap-2">
        <span
          className="rounded-full border-[1.5px] border-ink px-2.5 py-0.5 text-[11px] font-black tracking-widest"
          style={{ background: accent }}
        >
          {label}
        </span>
        <h3 className="font-display text-xl">{title}</h3>
      </div>
      <div className="mt-3 text-[15px] leading-relaxed">{children}</div>
    </section>
  );
}

export default function ResultView({
  result,
  name,
  solo,
  onRestart,
}: {
  result: DebutResult;
  name: string;
  solo: boolean;
  onRestart: () => void;
}) {
  const { profile: p, image } = result;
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

  return (
    <div className="flex flex-1 flex-col px-5 pb-14 pt-8">
      {/* 헤더 */}
      <div className="text-center animate-pop">
        <p className="inline-block rounded-full border-[1.5px] border-ink bg-butter px-4 py-1 text-[13px] font-black hard-shadow">
          🎉 {name}님, 데뷔를 축하합니다!
        </p>
        <p className="mt-5 text-sm font-bold text-ink/70">{solo ? "솔로 아티스트" : "신인 그룹"}</p>
        <h1 className="mt-1 break-keep font-display text-[44px] leading-[1.05] tracking-tight">{p.actNameEn}</h1>
        <p className="mt-1 font-display text-xl text-lilac-deep">{p.actName}</p>
      </div>

      {/* 무대 사진 */}
      <div className="relative mx-auto mt-6 w-full max-w-[360px] animate-pop">
        <div className="overflow-hidden rounded-[26px] border-2 border-ink bg-white p-2.5 hard-shadow">
          <div className="relative overflow-hidden rounded-[18px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={`${p.stageName}의 데뷔 무대 사진`} className="aspect-[2/3] w-full object-cover" />
            <span className="absolute left-3 top-3 rounded-full border-[1.5px] border-ink bg-white px-3 py-1 text-[11px] font-black">
              {p.agency}
            </span>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/40 to-transparent px-4 pb-4 pt-16 text-white">
              <p className="font-display text-[34px] leading-none">{p.stageName}</p>
              <p className="mt-1.5 text-[13px] font-bold">
                본명 {name} · {p.position.title}
              </p>
            </div>
          </div>
        </div>
        <Star className="sticker animate-floaty absolute -right-4 -top-5 h-14 w-14" style={{ ["--r" as string]: "14deg" }} />
        <Heart className="sticker animate-floaty absolute -left-5 bottom-20 h-12 w-12" style={{ ["--r" as string]: "-12deg", animationDelay: "-1s" }} />
      </div>

      {/* 태그라인 */}
      <div className="relative mx-auto mt-7 max-w-[340px] rounded-2xl border-2 border-ink bg-lilac px-5 py-3 text-center hard-shadow">
        <p className="text-[11px] font-black tracking-widest">📰 단독</p>
        <p className="mt-1 break-keep text-[17px] font-black leading-snug">{p.tagline}</p>
      </div>
      <p className="mt-4 break-keep text-center text-[15px] font-bold italic text-ink/80">“{p.greeting}”</p>

      {/* 요약 그리드 */}
      <div className="mt-6 grid grid-cols-2 gap-2.5 text-center">
        {[
          ["데뷔 형태", solo ? "솔로" : "그룹"],
          ["포지션", p.position.title],
          ["컨셉", p.concept.title],
          ["팬덤", p.fandom.name],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border-[1.5px] border-ink bg-white px-3 py-3">
            <p className="text-[11px] font-bold text-ink/55">{k}</p>
            <p className="mt-0.5 break-keep text-[15px] font-black leading-snug">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-5">
        <Section label="CONCEPT" title={solo ? "솔로 컨셉" : "그룹 컨셉"} accent="var(--sky-deep)">
          <p className="font-black">{p.concept.title}</p>
          <p className="mt-1 text-ink/85">{p.concept.desc}</p>
        </Section>

        <Section label="POSITION" title="포지션" accent="var(--butter)">
          <p className="font-black">{p.position.title}</p>
          <p className="mt-1 text-ink/85">{p.position.desc}</p>
        </Section>

        <Section label="MOE" title="모에화 캐릭터" accent="var(--pink)">
          <div className="flex items-center gap-4">
            <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-[#fff4fa] text-[44px]">
              {p.moe.emoji}
            </span>
            <div>
              <p className="font-black">{p.moe.name}</p>
              <p className="mt-1 text-ink/85">{p.moe.desc}</p>
            </div>
          </div>
        </Section>

        <Section label="PERSONALITY" title="성격" accent="var(--mint)">
          <div className="flex flex-wrap gap-1.5">
            {p.personality.keywords.map((k) => (
              <span key={k} className="rounded-full border-[1.5px] border-ink bg-[#effcf9] px-3 py-0.5 text-[13px] font-bold">
                #{k}
              </span>
            ))}
          </div>
          <p className="mt-2 text-ink/85">{p.personality.desc}</p>
        </Section>

        <Section label="CHARM" title="입덕 포인트" accent="var(--pink)">
          <ol className="space-y-2.5">
            {p.charmPoints.map((c, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-pink text-xs font-black">
                  {i + 1}
                </span>
                <span className="text-ink/90">{c}</span>
              </li>
            ))}
          </ol>
        </Section>

        <Section label="DISCOGRAPHY" title="최근 발매곡" accent="var(--lilac)">
          <ul className="divide-y-[1.5px] divide-dashed divide-ink/25">
            {p.songs.map((s, i) => (
              <li key={i} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <span
                  className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-ink text-lg"
                  style={{ background: `radial-gradient(circle, #fff 0 18%, ${p.fandom.colorHex} 19% 100%)` }}
                  aria-hidden
                >
                  <span className="sr-only">♪</span>
                </span>
                <div>
                  <p className="font-black">
                    {s.title}
                    <span className="ml-1.5 rounded border border-ink px-1.5 py-px align-middle text-[10px] font-bold">{s.kind}</span>
                  </p>
                  <p className="mt-0.5 text-[14px] text-ink/80">{s.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section label="RANKING" title="인기 순위" accent="var(--butter)">
          <p className="font-black">🏆 {p.ranking.headline}</p>
          <ul className="mt-2 space-y-1 text-ink/85">
            {p.ranking.details.map((d, i) => (
              <li key={i}>· {d}</li>
            ))}
          </ul>
        </Section>

        <Section label="RIVAL" title="라이벌" accent="var(--sky-deep)">
          <p className="font-black">⚡ VS {p.rival.name}</p>
          <p className="mt-1 text-ink/85">{p.rival.desc}</p>
        </Section>

        <Section label="FANDOM" title="팬덤 & 응원봉" accent="var(--mint)">
          <div className="flex items-center gap-4">
            <Lightstick className="h-24 w-10 shrink-0" color={p.fandom.colorHex} />
            <div>
              <p className="font-black">팬덤명 {p.fandom.name}</p>
              <p className="mt-1 flex items-center gap-1.5 text-ink/85">
                공식 컬러
                <span className="inline-block h-4 w-4 rounded-full border-[1.5px] border-ink" style={{ background: p.fandom.colorHex }} />
                {p.fandom.colorName}
              </p>
              <p className="mt-1 text-ink/85">{p.fandom.lightstick}</p>
            </div>
          </div>
        </Section>

        {/* 팬 한마디 */}
        <div className="relative rounded-2xl border-2 border-ink bg-[#fff6fb] px-5 py-4 hard-shadow">
          <p className="text-[11px] font-black tracking-widest text-ink/55">💬 팬 커뮤니티 베스트 댓글</p>
          <p className="mt-1.5 font-bold">{p.fanComment}</p>
          <Sparkle className="sticker absolute -right-3 -top-4 h-9 w-9" color="var(--butter)" />
        </div>
      </div>

      {/* 공유 */}
      <div className="mt-10 rounded-[26px] border-2 border-ink bg-white p-5 text-center hard-shadow">
        <p className="font-display text-xl">내 데뷔 소식 알리기 📣</p>
        <button onClick={onShare} disabled={busy} className="cta mt-4 w-full py-3.5 font-display text-lg">
          {busy ? "카드 만드는 중…" : "결과 공유하기"}
        </button>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button onClick={onSaveCard} disabled={busy} className="answer-btn rounded-xl py-3 text-[13px] font-bold">
            🖼️
            <br />
            카드 저장
          </button>
          <button onClick={onCopyLink} className="answer-btn rounded-xl py-3 text-[13px] font-bold">
            🔗
            <br />
            링크 복사
          </button>
          <button onClick={onShareX} className="answer-btn rounded-xl py-3 text-[13px] font-bold">
            𝕏
            <br />
            X 공유
          </button>
        </div>
      </div>

      <button onClick={onRestart} className="mx-auto mt-8 text-sm font-bold underline underline-offset-4">
        다른 사진으로 다시 데뷔하기 ↺
      </button>
      <p className="mt-6 text-center text-[11px] leading-relaxed text-ink/45">
        결과는 AI가 만든 재미용 가상 프로필이에요. 실제 아이돌·그룹·소속사와는 관련이 없어요.
      </p>

      {toast && (
        <div className="fixed inset-x-0 bottom-8 z-50 flex justify-center px-6">
          <p className="rounded-full border-2 border-ink bg-ink px-5 py-2.5 text-sm font-bold text-white animate-pop">{toast}</p>
        </div>
      )}
    </div>
  );
}
