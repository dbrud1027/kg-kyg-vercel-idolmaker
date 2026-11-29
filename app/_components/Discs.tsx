"use client";

import { useState } from "react";
import type { ConceptId } from "./types";

type Song = { title: string; kind: string; desc: string };

/** 곡별 색 변화 (색상 회전 각도) */
const HUES = [0, 75, 200];

/** 컨셉별 음반 모양 (SVG). accent = 팬덤 공식 컬러 */
function Disc({ concept, accent, index }: { concept: ConceptId; accent: string; index: number }) {
  const id = `d${index}`;
  switch (concept) {
    // 청량: 하늘색 반투명 컬러 바이닐 + 물방울
    case "teen":
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <defs>
            <radialGradient id={`${id}g`} cx="35%" cy="30%">
              <stop offset="0" stopColor="#e9fbff" stopOpacity="0.95" />
              <stop offset="0.6" stopColor="#7fd6ff" stopOpacity="0.85" />
              <stop offset="1" stopColor="#3aa8f0" stopOpacity="0.9" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="47" fill={`url(#${id}g)`} stroke="#fff" strokeWidth="1.5" />
          {[40, 33, 26].map((r) => (
            <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.8" />
          ))}
          <circle cx="50" cy="50" r="15" fill="#fff" />
          <circle cx="50" cy="50" r="10" fill={accent} opacity="0.6" />
          <circle cx="50" cy="50" r="2.5" fill="#0e1550" />
          <circle cx="28" cy="26" r="4" fill="#fff" opacity="0.8" />
          <circle cx="72" cy="70" r="2.5" fill="#fff" opacity="0.7" />
        </svg>
      );
    // 큐트: 하트 모양 픽처 디스크
    case "cute":
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <defs>
            <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffd3ea" />
              <stop offset="1" stopColor="#ff7ac8" />
            </linearGradient>
          </defs>
          <path
            d="M50 92S6 64 6 33C6 18 17 7 31 7c8.5 0 15 4.4 19 11 4-6.6 10.5-11 19-11 14 0 25 11 25 26 0 31-44 59-44 59z"
            fill={`url(#${id}g)`}
            stroke="#fff"
            strokeWidth="2"
          />
          {[30, 23].map((r) => (
            <circle key={r} cx="50" cy="44" r={r} fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="0.8" />
          ))}
          <circle cx="50" cy="44" r="12" fill="#fff" />
          <path d="M50 51s-7-4.3-7-8.6c0-2.3 1.7-4 3.8-4 1.4 0 2.6.7 3.2 1.9.6-1.2 1.8-1.9 3.2-1.9 2.1 0 3.8 1.7 3.8 4 0 4.3-7 8.6-7 8.6z" fill={accent} />
          <path d="M22 24c2-4 5-6 9-6.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );
    // 키치: 무지개빛 CD + 스티커
    case "kitsch":
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <defs>
            <clipPath id={`${id}c`}>
              <circle cx="50" cy="50" r="47" />
            </clipPath>
          </defs>
          <foreignObject x="3" y="3" width="94" height="94" clipPath={`url(#${id}c)`}>
            <div
              style={{
                width: "100%",
                height: "100%",
                background:
                  "conic-gradient(from 20deg, #e8e8f0, #ffd1f0, #c8f7ff, #fff6b0, #d9c8ff, #e8e8f0, #ffd1f0, #c8f7ff, #e8e8f0)",
              }}
            />
          </foreignObject>
          <circle cx="50" cy="50" r="47" fill="none" stroke="#fff" strokeWidth="1.5" />
          <circle cx="50" cy="50" r="13" fill="rgba(255,255,255,0.75)" stroke="#bbb" strokeWidth="0.8" />
          <circle cx="50" cy="50" r="6" fill="#070a2b" />
          <g transform="rotate(-15 74 26)">
            <rect x="62" y="16" width="26" height="16" rx="3" fill="#ffe873" stroke="#15131c" strokeWidth="1.5" />
            <text x="75" y="27.5" textAnchor="middle" fontSize="8" fontWeight="900" fill="#15131c">
              NEW!
            </text>
          </g>
          <path d="M18 70l4 2-4 2-2 4-2-4-4-2 4-2 2-4z" fill={accent} stroke="#15131c" strokeWidth="1" />
        </svg>
      );
    // 다크: 블랙 바이닐 + 레드 라벨
    case "dark":
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <circle cx="50" cy="50" r="47" fill={["#0b0b10", "#4a0b1c", "#1d1250"][index % 3]} stroke="#8a8aa0" strokeWidth="1" />
          {[43, 39, 35, 31, 27, 23].map((r) => (
            <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="0.8" />
          ))}
          <path d="M20 30 A35 35 0 0 1 42 16" stroke="#fff" strokeOpacity="0.35" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="50" cy="50" r="15" fill="#b3122e" />
          <circle cx="50" cy="50" r="15" fill={accent} opacity="0.35" />
          <path d="M50 42l2.4 5 5.4.6-4 3.8 1.1 5.4L50 54l-4.9 2.8 1.1-5.4-4-3.8 5.4-.6z" fill="#0b0b10" />
          <circle cx="50" cy="50" r="2" fill="#ddd" />
        </svg>
      );
    // 힙합: 카세트 테이프
    case "crush":
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <rect x="4" y="20" width="92" height="60" rx="7" fill={["#1c1c26", "#2b1d4f", "#3a1620"][index % 3]} stroke="#fff" strokeWidth="1.5" />
          <rect x="12" y="27" width="76" height="30" rx="4" fill={accent} />
          <rect x="12" y="27" width="76" height="9" rx="2" fill="#ffe873" />
          <rect x="24" y="40" width="52" height="14" rx="7" fill="#1c1c26" />
          <circle cx="33" cy="47" r="5" fill="#eee" />
          <circle cx="67" cy="47" r="5" fill="#eee" />
          <circle cx="33" cy="47" r="2" fill="#1c1c26" />
          <circle cx="67" cy="47" r="2" fill="#1c1c26" />
          <path d="M26 80l6-14h36l6 14" fill="#2a2a36" stroke="#fff" strokeWidth="1" />
          <circle cx="40" cy="73" r="2" fill="#777" />
          <circle cx="60" cy="73" r="2" fill="#777" />
        </svg>
      );
    // 몽환: 홀로그램 라벤더 바이닐 + 별 라벨
    case "dreamy":
    default:
      return (
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <defs>
            <radialGradient id={`${id}g`} cx="40%" cy="35%">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.35" stopColor="#e6dcff" />
              <stop offset="0.7" stopColor="#b9a4ff" />
              <stop offset="1" stopColor="#8f7cf0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="47" fill={`url(#${id}g)`} stroke="#fff" strokeWidth="1.5" />
          {[41, 35, 29].map((r) => (
            <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="0.7" />
          ))}
          <circle cx="50" cy="50" r="14" fill="#2b2470" />
          <path d="M50 39c1 6.5 4.5 10 11 11-6.5 1-10 4.5-11 11-1-6.5-4.5-10-11-11 6.5-1 10-4.5 11-11z" fill={accent} />
          <circle cx="50" cy="50" r="2" fill="#fff" />
          <circle cx="24" cy="30" r="1.6" fill="#fff" />
          <circle cx="76" cy="66" r="1.2" fill="#fff" />
        </svg>
      );
  }
}

export default function Discs({ songs, concept, accent }: { songs: Song[]; concept: ConceptId; accent: string }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="grid grid-cols-3 gap-3">
      {songs.map((s, i) => {
        const shown = open === i;
        return (
          <div key={i} className="relative flex flex-col items-center text-center">
            <button
              type="button"
              aria-label={`${s.title} 곡 설명 보기`}
              aria-expanded={shown}
              onMouseEnter={() => setOpen(i)}
              onMouseLeave={() => setOpen((v) => (v === i ? null : v))}
              onFocus={() => setOpen(i)}
              onBlur={() => setOpen((v) => (v === i ? null : v))}
              onClick={() => setOpen((v) => (v === i ? null : i))}
              className="group relative aspect-square w-full max-w-[104px] drop-shadow-[0_0_12px_rgba(160,130,255,0.55)] transition-transform hover:-translate-y-1"
            >
              {/* 같은 컨셉이라도 곡마다 음반 색이 달라요 */}
              <span className="block h-full w-full" style={concept === "dark" || concept === "crush" ? undefined : { filter: `hue-rotate(${HUES[i % HUES.length]}deg) saturate(${i ? 1.15 : 1})` }}>
                <span className={`block h-full w-full ${concept === "crush" ? "" : "group-hover:animate-spin-slow"}`}>
                  <Disc concept={concept} accent={accent} index={i} />
                </span>
              </span>
              {i === 0 && (
                <span className="absolute -right-1 -top-1 rounded-full bg-pink px-1.5 py-0.5 text-[10px] font-black text-white shadow">
                  TITLE
                </span>
              )}
            </button>
            <p className="mt-2 line-clamp-2 text-[13px] font-black leading-tight">{s.title}</p>
            <p className="mt-0.5 text-[11px] text-white/60">{s.kind}</p>
            {shown && (
              <div
                role="tooltip"
                className={`absolute bottom-[calc(100%-8px)] z-20 w-44 rounded-xl border border-white/50 bg-[#141a5c]/95 px-3 py-2 text-left text-[12px] leading-snug shadow-[0_0_18px_rgba(155,108,255,0.6)] animate-pop ${
                  i === 0 ? "left-0" : i === 2 ? "right-0" : "left-1/2 -translate-x-1/2"
                }`}
              >
                <p className="font-black text-lilac">♪ {s.title}</p>
                <p className="mt-0.5 text-white/90">{s.desc}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
