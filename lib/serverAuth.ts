import { timingSafeEqual } from "node:crypto";
import { getAuth } from "firebase-admin/auth";
import { getAdminApp, getAdminEmails } from "./store";

/**
 * Google 로그인(Firebase Authentication) 검증과 권한 구분.
 * - 브라우저는 로그인 후 받은 ID 토큰을 `Authorization: Bearer <토큰>` 으로 보내요.
 * - User(일반 회원): 토큰이 유효한 모든 Google 계정
 * - Admin(관리자): Firestore config/admins 의 이메일 목록에 있는 계정
 *   (첫 관리자는 로그인한 상태에서 ADMIN_PASSWORD 를 한 번 입력해 스스로 등록해요)
 */
export type AuthUser = { uid: string; email: string; name: string; picture: string };

export class AuthError extends Error {
  constructor(
    message: string,
    public status = 401,
  ) {
    super(message);
  }
}

export async function getUser(req: Request): Promise<AuthUser | null> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return null;
  const app = getAdminApp();
  if (!app) return null;
  try {
    const d = await getAuth(app).verifyIdToken(token);
    return { uid: d.uid, email: (d.email ?? "").toLowerCase(), name: String(d.name ?? ""), picture: String(d.picture ?? "") };
  } catch {
    return null;
  }
}

export async function requireUser(req: Request): Promise<AuthUser> {
  const u = await getUser(req);
  if (!u) throw new AuthError("Google 로그인이 필요해요.", 401);
  return u;
}

export async function isAdmin(u: AuthUser | null): Promise<boolean> {
  if (!u?.email) return false;
  return (await getAdminEmails()).includes(u.email);
}

export async function requireAdmin(req: Request): Promise<AuthUser> {
  const u = await requireUser(req);
  if (!(await isAdmin(u))) throw new AuthError("관리자 권한이 없는 계정이에요.", 403);
  return u;
}

/** 첫 관리자 등록용 비밀번호 확인 */
export function checkAdminPassword(input: string) {
  const secret = process.env.ADMIN_PASSWORD || "";
  const a = Buffer.from(input);
  const b = Buffer.from(secret);
  return secret.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

/** 라우트에서 공통으로 쓰는 오류 응답 */
export function errorResponse(err: unknown, fallback = "요청을 처리하지 못했어요.") {
  if (err instanceof AuthError) return Response.json({ error: err.message }, { status: err.status });
  const status = (err as { status?: number })?.status;
  if (status && status >= 400 && status < 500) return Response.json({ error: (err as Error).message }, { status });
  console.error(err);
  return Response.json({ error: err instanceof Error ? err.message : fallback }, { status: 500 });
}
