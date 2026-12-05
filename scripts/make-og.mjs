// 공유 썸네일(OG 이미지) 만들기: node scripts/make-og.mjs
// assets/og/og-background.png(GPT 이미지로 생성한 배경) + 타이틀 로고 + 문구
// → app/opengraph-image.jpg, app/twitter-image.jpg (1200x630, 가운데 630x630 안에 핵심 요소 → 1:1로 잘려도 OK)
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import sharp from "sharp";

const browsers = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
];
const browser = browsers.find(existsSync);
if (!browser) throw new Error("Chrome/Edge 를 찾지 못했어요.");

const tmp = resolve(".og-tmp");
mkdirSync(tmp, { recursive: true });
const shot = resolve(tmp, "og.png");
execFileSync(browser, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--allow-file-access-from-files",
  "--force-device-scale-factor=1",
  "--window-size=1200,630",
  "--virtual-time-budget=8000",
  `--user-data-dir=${resolve(tmp, "profile")}`,
  `--screenshot=${shot}`,
  pathToFileURL(resolve("assets/og/og-template.html")).href,
]);

const out = "app/opengraph-image.jpg";
await sharp(shot).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(out);
copyFileSync(out, "app/twitter-image.jpg");
const { width, height } = await sharp(out).metadata();

const size = statSync(out).size;
console.log(`${out} ${width}x${height} ${(size / 1024).toFixed(0)}KB`);

// 1:1 로 잘렸을 때 미리보기 (가운데 630x630)
await sharp(out).extract({ left: 285, top: 0, width: 630, height: 630 }).toFile(resolve(tmp, "square-preview.png"));
rmSync(resolve(tmp, "profile"), { recursive: true, force: true });
