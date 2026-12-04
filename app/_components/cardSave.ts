"use client";

import type { DebutResult } from "./types";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** 가로 maxW 로 줄여서 data URL 로. 지정 길이를 넘으면 품질을 낮춰 다시 시도해요. */
async function shrink(src: string, maxW: number, type: "image/jpeg" | "image/webp", quality: number, maxLen: number) {
  const img = await loadImage(src);
  const scale = Math.min(1, maxW / img.width);
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  let q = quality;
  let out = c.toDataURL(type, q);
  while (out.length > maxLen && q > 0.4) {
    q -= 0.08;
    out = c.toDataURL(type, q);
  }
  return out.length <= maxLen ? out : null;
}

/** 보관함 저장용 요청 본문을 만들어요 (서버 크기 제한에 맞춰 이미지를 줄여요) */
export async function buildCardPayload(result: DebutResult, name: string) {
  const [image, thumb, lightstick, moe] = await Promise.all([
    shrink(result.image, 900, "image/jpeg", 0.85, 700_000),
    shrink(result.image, 360, "image/jpeg", 0.78, 100_000),
    result.lightstick ? shrink(result.lightstick, 320, "image/webp", 0.86, 100_000) : null,
    result.moe ? shrink(result.moe, 320, "image/webp", 0.86, 100_000) : null,
  ]);
  if (!image || !thumb) throw new Error("이미지를 줄이지 못했어요.");
  return { name, concept: result.concept, solo: result.solo, profile: result.profile, image, thumb, lightstick, moe };
}
