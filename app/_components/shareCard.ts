import type { PublicProfile } from "./types";

const W = 1080;
const H = 1920;
const INK = "#15131c";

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

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string, rot = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineWidth = 12;
  ctx.strokeStyle = "#fff";
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
}

/** 결과를 9:16 공유용 카드 이미지(PNG Blob)로 그려요 */
export async function drawShareCard(profile: PublicProfile, image: string, name: string, solo: boolean): Promise<Blob> {
  await document.fonts.ready;
  const display = fontVar("--font-black-han", "sans-serif");
  const sans = fontVar("--font-noto", "sans-serif");

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // 배경: 하늘색 모눈종이
  ctx.fillStyle = "#dce5ff";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // 상단 라벨
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `400 46px ${display}`;
  ctx.fillText("✦ IDOL MAKER · 데뷔 프로필 ✦", W / 2, 84);

  // 사진 프레임 (2:3)
  const px = 130;
  const py = 140;
  const pw = 820;
  const ph = 1230;
  ctx.save();
  ctx.shadowColor = "rgba(21,19,28,0.25)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, px - 20, py - 20, pw + 40, ph + 40, 40);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.restore();
  roundRect(ctx, px - 20, py - 20, pw + 40, ph + 40, 40);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();

  const img = await loadImage(image);
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 24);
  ctx.clip();
  const scale = Math.max(pw / img.width, ph / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
  // 아래쪽 그라데이션 + 이름
  const g = ctx.createLinearGradient(0, py + ph - 300, 0, py + ph);
  g.addColorStop(0, "rgba(21,19,28,0)");
  g.addColorStop(1, "rgba(21,19,28,0.78)");
  ctx.fillStyle = g;
  ctx.fillRect(px, py + ph - 300, pw, 300);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  const member = solo ? profile.stageName : `${profile.stageName}`;
  fitFont(ctx, member, display, "400", 96, pw - 80);
  ctx.fillText(member, px + 44, py + ph - 120);
  ctx.font = `700 38px ${sans}`;
  ctx.fillText(`본명 ${name} · ${profile.position.title}`, px + 46, py + ph - 52);

  // 소속사 칩
  ctx.font = `700 32px ${sans}`;
  const chip = profile.agency;
  const cw = ctx.measureText(chip).width + 52;
  roundRect(ctx, px + 30, py + 30, cw, 62, 31);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillText(chip, px + 56, py + 62);

  star(ctx, px + pw + 4, py + 30, 58, "#ffe873", 0.25);
  star(ctx, px - 6, py + ph - 20, 40, "#ff86bd", -0.2);

  // 그룹/활동명
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  const title = profile.actNameEn;
  fitFont(ctx, title, display, "400", 128, W - 140);
  ctx.fillText(title, W / 2, 1490);

  ctx.font = `900 46px ${sans}`;
  const sub = solo ? `솔로 아티스트 ${profile.actName}` : `${profile.actName}의 ${profile.stageName}`;
  fitFont(ctx, sub, sans, "900", 46, W - 160);
  ctx.fillText(sub, W / 2, 1580);

  // 태그라인 말풍선
  ctx.font = `700 38px ${sans}`;
  const tag = `“${profile.tagline}”`;
  const ts = fitFont(ctx, tag, sans, "700", 38, W - 220);
  const tw = ctx.measureText(tag).width + 80;
  roundRect(ctx, (W - tw) / 2, 1640, tw, 90, 45);
  ctx.fillStyle = "#c8b5ff";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `700 ${ts}px ${sans}`;
  ctx.fillText(tag, W / 2, 1686);

  ctx.font = `500 32px ${sans}`;
  ctx.fillStyle = "#4a4458";
  ctx.fillText(`팬덤 ${profile.fandom.name} · ${profile.concept.title} 컨셉`, W / 2, 1782);

  ctx.font = `400 34px ${display}`;
  ctx.fillStyle = INK;
  ctx.fillText(`나도 데뷔하기 👉 ${location.host}`, W / 2, 1856);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("카드 생성 실패"))), "image/png"),
  );
}
