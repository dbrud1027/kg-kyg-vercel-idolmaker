import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * 관리자 인증: ADMIN_PASSWORD 환경 변수와 비교하고, 맞으면 서명된 쿠키(12시간)를 줘요.
 */
// Firebase Hosting 은 "__session" 이름의 쿠키만 서버로 전달해요
export const ADMIN_COOKIE = "__session";
const TTL_MS = 12 * 60 * 60 * 1000;

function secret() {
  return process.env.ADMIN_PASSWORD || "";
}

function sign(payload: string) {
  return createHmac("sha256", `idolmaker:${secret()}`).update(payload).digest("hex");
}

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function adminConfigured() {
  return secret().length > 0;
}

export function checkPassword(input: string) {
  return adminConfigured() && safeEqual(input, secret());
}

export function makeToken() {
  const exp = String(Date.now() + TTL_MS);
  return `${exp}.${sign(exp)}`;
}

export async function isAdmin(): Promise<boolean> {
  if (!adminConfigured()) return false;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value ?? "";
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, sign(exp));
}

export function unauthorized() {
  return Response.json({ error: "관리자 로그인이 필요해요." }, { status: 401 });
}
