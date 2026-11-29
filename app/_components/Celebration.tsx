"use client";

import { useEffect, useRef, useState } from "react";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  color: string;
  shape: "rect" | "star" | "dot" | "ribbon";
  life: number;
  ttl: number;
  wobble: number;
};

const PALETTE = ["#ff7ac8", "#c9b4ff", "#9b6cff", "#ffe873", "#8ce8d4", "#6f8cff", "#ffffff"];

function star(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 === 0 ? r : r * 0.32;
    const a = (Math.PI / 4) * i;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * 결과 화면이 뜰 때 "빵!" — 화면 아래 양쪽(과 가운데)에서 꽃가루와 반짝이가 위로 터져요.
 * 약 3.5초 뒤 저절로 사라지고, 동작 줄이기 설정이면 건너뛰어요.
 */
export default function Celebration({ accent }: { accent?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // 동작 줄이기 설정이면 아무것도 그리지 않아요 (투명한 캔버스만 남아요)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      // 화면 전체가 아니라 가운데 레이아웃(최대 440px) 크기만큼만
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
    };
    resize();
    window.addEventListener("resize", resize);

    const colors = accent ? [...PALETTE, accent, accent] : PALETTE;
    const W = () => canvas.width;
    const H = () => canvas.height;
    const parts: Particle[] = [];

    /** (x, 각도) 에서 한 번 펑 */
    const burst = (x: number, angle: number, spread: number, count: number, power: number) => {
      for (let i = 0; i < count; i++) {
        const a = angle + (Math.random() - 0.5) * spread;
        const speed = power * (0.55 + Math.random() * 0.6) * dpr;
        const r = Math.random();
        parts.push({
          x,
          y: H() + 10 * dpr,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.35,
          size: (r < 0.2 ? 9 : 6 + Math.random() * 5) * dpr,
          color: colors[(Math.random() * colors.length) | 0],
          shape: r < 0.22 ? "star" : r < 0.38 ? "dot" : r < 0.52 ? "ribbon" : "rect",
          life: 0,
          ttl: 150 + Math.random() * 70,
          wobble: Math.random() * Math.PI * 2,
        });
      }
    };

    const up = -Math.PI / 2;
    // 양쪽 팡파레 두 번, 가운데 반짝이 한 번
    const timers = [
      window.setTimeout(() => {
        burst(W() * 0.05, up + 0.38, 0.55, 90, 23);
        burst(W() * 0.95, up - 0.38, 0.55, 90, 23);
      }, 120),
      window.setTimeout(() => burst(W() * 0.5, up, 0.9, 70, 21), 380),
      window.setTimeout(() => {
        burst(W() * 0.12, up + 0.25, 0.5, 55, 20);
        burst(W() * 0.88, up - 0.25, 0.5, 55, 20);
      }, 720),
    ];

    let raf = 0;
    let flash = 1;
    const tick = () => {
      ctx.clearRect(0, 0, W(), H());

      // 아래쪽에서 번쩍
      if (flash > 0) {
        const g = ctx.createRadialGradient(W() / 2, H(), 0, W() / 2, H(), H() * 0.7);
        g.addColorStop(0, `rgba(255,240,255,${0.55 * flash})`);
        g.addColorStop(1, "rgba(255,240,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W(), H());
        flash -= 0.04;
      }

      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life++;
        p.vy += 0.32 * dpr; // 중력
        p.vx *= 0.985; // 공기 저항
        p.vy *= 0.985;
        p.wobble += 0.12;
        p.x += p.vx + Math.sin(p.wobble) * 0.6 * dpr;
        p.y += p.vy;
        p.rot += p.vr;
        const alpha = Math.max(0, 1 - Math.max(0, p.life - p.ttl * 0.6) / (p.ttl * 0.4));
        if (alpha <= 0 || p.y > H() + 60 * dpr) {
          parts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "star") {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12 * dpr;
          star(ctx, p.size);
        } else if (p.shape === "dot") {
          ctx.shadowColor = "#fff";
          ctx.shadowBlur = 10 * dpr;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.35, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === "ribbon") {
          ctx.scale(1, Math.cos(p.wobble * 1.5));
          ctx.fillRect(-p.size * 0.25, -p.size, p.size * 0.5, p.size * 2);
        } else {
          ctx.scale(1, Math.cos(p.wobble));
          ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
        }
        ctx.restore();
      }

      if (parts.length || flash > 0 || performance.now() - start < 1000) raf = requestAnimationFrame(tick);
      else setDone(true);
    };
    const start = performance.now();
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("resize", resize);
    };
  }, [accent]);

  if (done) return null;
  return <canvas ref={ref} className="pointer-events-none fixed inset-y-0 left-1/2 z-[60] h-full w-full max-w-[440px] -translate-x-1/2" aria-hidden />;
}
