import { FRAME_INSET, FRAME_SRC, type FrameId } from "./frames";
import type { PublicProfile } from "./types";

const W = 1080;
const H = 1920;

function fontVar(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** 가로 폭에 맞게 글자 크기를 줄여요 */
function fitFont(ctx: CanvasRenderingContext2D, text: string, family: string, weight: string, size: number, maxW: number) {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${family}`;
    if (ctx.measureText(text).width <= maxW) break;
    s -= 4;
  } while (s > 20);
  return s;
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/** 결과를 9:16 공유용 카드 이미지(PNG Blob)로 그려요 */
/** 결과를 9:16 공유용 카드 이미지(PNG Blob)로 그려요. 결과 화면과 같은 폴꾸 데코를 사진 위에 얹어요. */
export async function drawShareCard(
  profile: PublicProfile,
  image: string,
  name: string,
  solo: boolean,
  frame: FrameId,
): Promise<Blob> {
  await document.fonts.ready;
  const display = fontVar("--font-black-han", "sans-serif");
  const sans = fontVar("--font-noto", "sans-serif");
  const color = profile.fandom.colorHex;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const [bg, logo, photo, deco] = await Promise.all([
    loadImage("/stage-bg.jpg").catch(() => null),
    loadImage("/title-logo.png").catch(() => null),
    loadImage(image),
    loadImage(FRAME_SRC[frame]).catch(() => null),
  ]);

  // 무대 배경
  ctx.fillStyle = "#070a2b";
  ctx.fillRect(0, 0, W, H);
  if (bg) drawCover(ctx, bg, 0, 0, W, H);
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, "rgba(7,10,43,0.25)");
  shade.addColorStop(0.6, "rgba(7,10,43,0.45)");
  shade.addColorStop(1, "rgba(7,10,43,0.9)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  // 로고
  if (logo) {
    const lw = 360;
    const lh = (logo.height / logo.width) * lw;
    ctx.drawImage(logo, (W - lw) / 2, 26, lw, lh);
  }

  // 폴꾸 포토카드: 데코 영역(2:3) 안에 사진 자리
  const dw = 940;
  const dh = 1410;
  const dx = (W - dw) / 2;
  const dy = 236;
  const inset = FRAME_INSET[frame];
  const px = dx + (dw * inset.x) / 100;
  const py = dy + (dh * inset.y) / 100;
  const pw = dw - (dw * inset.x * 2) / 100;
  const ph = dh - (dh * inset.y * 2) / 100;

  // 사진 뒤 네온 + 흰 테두리
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 80;
  roundRect(ctx, px - 10, py - 10, pw + 20, ph + 20, 30);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 22);
  ctx.clip();
  drawCover(ctx, photo, px, py, pw, ph);
  ctx.restore();

  // 데코 스티커 오버레이
  if (deco) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(deco, dx, dy, dw, dh);
    ctx.restore();
  }

  // 이름 (결과 화면처럼 사진 아래 네온 글씨)
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  fitFont(ctx, profile.stageName, display, "400", 104, W - 200);
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#fff";
  ctx.fillText(profile.stageName, W / 2, dy + dh + 42);
  ctx.shadowBlur = 6;
  ctx.fillText(profile.stageName, W / 2, dy + dh + 42);
  ctx.restore();

  ctx.font = `700 34px ${sans}`;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  const sub = `${solo ? "솔로 아티스트" : profile.actNameEn} · ${profile.position.title}`;
  fitFont(ctx, sub, sans, "700", 34, W - 180);
  ctx.fillText(sub, W / 2, dy + dh + 122);

  ctx.font = `700 30px ${sans}`;
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  const tag = `“${profile.headlines[0] ?? ""}”`;
  fitFont(ctx, tag, sans, "700", 30, W - 200);
  ctx.fillText(tag, W / 2, dy + dh + 176);

  ctx.font = `400 30px ${display}`;
  ctx.fillStyle = "#c9b4ff";
  ctx.fillText(`나도 데뷔하기 👉 ${location.host}`, W / 2, H - 34);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("카드 생성 실패"))), "image/png"),
  );
}
