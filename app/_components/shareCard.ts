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

function glowText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number) {
  ctx.save();
  ctx.shadowColor = "rgba(170,130,255,0.95)";
  ctx.shadowBlur = 28;
  ctx.fillStyle = "#fff";
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 8;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function sparkLine(ctx: CanvasRenderingContext2D, y: number, inset: number) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  ctx.shadowColor = "#fff";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(inset + 30, y);
  ctx.lineTo(W - inset - 30, y);
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = "34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✦", inset + 14, y);
  ctx.fillText("✦", W - inset - 14, y);
  ctx.restore();
}

/** 결과를 9:16 공유용 카드 이미지(PNG Blob)로 그려요 */
export async function drawShareCard(profile: PublicProfile, image: string, name: string, solo: boolean): Promise<Blob> {
  await document.fonts.ready;
  const display = fontVar("--font-black-han", "sans-serif");
  const sans = fontVar("--font-noto", "sans-serif");
  const color = profile.fandom.colorHex;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const [bg, logo, photo] = await Promise.all([
    loadImage("/stage-bg.jpg").catch(() => null),
    loadImage("/title-logo.png").catch(() => null),
    loadImage(image),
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
    const lw = 420;
    const lh = (logo.height / logo.width) * lw;
    ctx.drawImage(logo, (W - lw) / 2, 34, lw, lh);
  }

  // 사진 프레임 (2:3)
  const pw = 760;
  const ph = 1140;
  const px = (W - pw) / 2;
  const py = 330;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 70;
  roundRect(ctx, px - 14, py - 14, pw + 28, ph + 28, 36);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 26);
  ctx.clip();
  drawCover(ctx, photo, px, py, pw, ph);
  const g = ctx.createLinearGradient(0, py + ph - 320, 0, py + ph);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.8)");
  ctx.fillStyle = g;
  ctx.fillRect(px, py + ph - 320, pw, 320);
  ctx.restore();

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  fitFont(ctx, profile.stageName, display, "400", 100, pw - 80);
  glowText(ctx, profile.stageName, px + 40, py + ph - 120);
  ctx.font = `700 36px ${sans}`;
  ctx.fillStyle = "#fff";
  ctx.fillText(`본명 ${name} · ${profile.position.title}`, px + 42, py + ph - 50);

  // LIVE 배지
  roundRect(ctx, px + pw - 150, py + 28, 120, 48, 10);
  ctx.fillStyle = "#ef4444";
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = `900 28px ${sans}`;
  ctx.textAlign = "center";
  ctx.fillText("● LIVE", px + pw - 90, py + 53);

  // 그룹/활동명
  sparkLine(ctx, 1530, 90);
  ctx.textAlign = "center";
  fitFont(ctx, profile.actNameEn, display, "400", 120, W - 160);
  glowText(ctx, profile.actNameEn, W / 2, 1612);
  ctx.fillStyle = "#fff";
  const sub = solo ? `솔로 아티스트 ${profile.actName}` : `${profile.actName}의 ${profile.stageName}`;
  fitFont(ctx, sub, sans, "900", 44, W - 180);
  ctx.fillText(sub, W / 2, 1700);
  sparkLine(ctx, 1760, 90);

  ctx.font = `700 34px ${sans}`;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  const tag = `“${profile.headlines[0] ?? ""}”`;
  fitFont(ctx, tag, sans, "700", 34, W - 200);
  ctx.fillText(tag, W / 2, 1810);

  ctx.font = `400 32px ${display}`;
  ctx.fillStyle = "#c9b4ff";
  ctx.fillText(`나도 데뷔하기 👉 ${location.host}`, W / 2, 1872);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("카드 생성 실패"))), "image/png"),
  );
}
