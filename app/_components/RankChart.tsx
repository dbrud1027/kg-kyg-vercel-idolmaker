"use client";

import { useState } from "react";

/**
 * 데뷔 후 8주 주간 순위 꺾은선 그래프 (단일 시리즈, 1위가 맨 위).
 * 각 점에 마우스를 올리거나 탭하면 순위가 떠요.
 */
export default function RankChart({ weekly, color }: { weekly: number[]; color: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 320;
  const H = 186;
  const pad = { l: 34, r: 14, t: 36, b: 26 };
  const worst = Math.max(10, Math.ceil(Math.max(...weekly) / 10) * 10);
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, weekly.length - 1);
  // 1위가 위쪽
  const y = (rank: number) => pad.t + ((rank - 1) / (worst - 1)) * (H - pad.t - pad.b);
  const ticks = [1, Math.round(worst / 2), worst];
  const best = Math.min(...weekly);
  const bestIdx = weekly.indexOf(best);
  const path = weekly.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(r).toFixed(1)}`).join(" ");
  const area = `${path} L${x(weekly.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`주간 순위 변화, 최고 ${best}위`}>
        <defs>
          <linearGradient id="rankArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.45" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#fff" strokeOpacity="0.14" strokeDasharray="3 4" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#fff" fillOpacity="0.6">
              {t}위
            </text>
          </g>
        ))}
        {weekly.map((_, i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#fff" fillOpacity="0.6">
            {i + 1}주
          </text>
        ))}
        <path d={area} fill="url(#rankArea)" />
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={pad.t - 6} y2={H - pad.b} stroke="#fff" strokeOpacity="0.4" />
        )}
        {weekly.map((r, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(r)} r={i === bestIdx || hover === i ? 5.5 : 4} fill={i === bestIdx ? "#ffe873" : color} stroke="#0e1550" strokeWidth="2" />
            {/* 넓은 터치 영역 */}
            <rect
              x={x(i) - 18}
              y={pad.t - 10}
              width="36"
              height={H - pad.t - pad.b + 20}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onClick={() => setHover((v) => (v === i ? null : i))}
            />
          </g>
        ))}
        {hover === null && (
          <g>
            <rect x={Math.min(x(bestIdx) - 30, W - pad.r - 60)} y={y(best) - 26} width="60" height="18" rx="9" fill="#ffe873" />
            <text x={Math.min(x(bestIdx), W - pad.r - 30)} y={y(best) - 13.5} textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#15131c">
              최고 {best}위
            </text>
          </g>
        )}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-lg border border-white/40 bg-[#141a5c] px-2.5 py-1 text-[12px] font-bold shadow-lg"
          style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(weekly[hover]) / H) * 100}%`, marginTop: -40 }}
        >
          {hover + 1}주차 · <span className="text-butter">{weekly[hover]}위</span>
        </div>
      )}
    </div>
  );
}
