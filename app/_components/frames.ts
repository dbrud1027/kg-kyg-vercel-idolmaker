import type { ConceptId } from "./types";

/** GPT로 만든 컬러별 폴꾸 탑로더 프레임 (가운데가 투명한 2:3 PNG) */
export type FrameId = "pink" | "aqua" | "lavender" | "yellow" | "black";

export const FRAME_SRC: Record<FrameId, string> = {
  pink: "/frames/pink.png",
  aqua: "/frames/aqua.png",
  lavender: "/frames/lavender.png",
  yellow: "/frames/yellow.png",
  black: "/frames/black.png",
};

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return [h, s, l];
}

/** 팬덤 공식 컬러에 가장 잘 어울리는 프레임을 골라요 */
export function pickFrame(colorHex: string, concept: ConceptId): FrameId {
  if (concept === "dark") return "black";
  if (!/^#[0-9a-fA-F]{6}$/.test(colorHex)) return "lavender";
  const [h, s, l] = hexToHsl(colorHex);
  if (l < 0.18) return "black";
  if (s < 0.15) return l > 0.75 ? "lavender" : "black";
  if (h < 20 || h >= 320) return "pink";
  if (h < 70) return "yellow";
  if (h < 210) return "aqua";
  if (h < 265) return "aqua";
  return "lavender";
}

/** 오버레이(800×1200) 안에서 사진이 놓일 자리 (좌우·상하 여백 %) */
export const FRAME_INSET: Record<FrameId, { x: number; y: number }> = {
  pink: { x: 12, y: 10 },
  aqua: { x: 12, y: 10 },
  lavender: { x: 12, y: 10 },
  yellow: { x: 12, y: 10 },
  black: { x: 12, y: 10 },
};
