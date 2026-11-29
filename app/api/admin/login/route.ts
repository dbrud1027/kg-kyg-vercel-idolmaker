import { cookies } from "next/headers";
import { ADMIN_COOKIE, adminConfigured, checkPassword, isAdmin, makeToken } from "@/lib/adminAuth";
import { hasStore } from "@/lib/store";

/** 로그인 상태 확인 */
export async function GET() {
  return Response.json({ loggedIn: await isAdmin(), configured: adminConfigured(), store: hasStore() });
}

/** 로그인 */
export async function POST(req: Request) {
  if (!adminConfigured())
    return Response.json(
      { error: "서버에 ADMIN_PASSWORD 가 설정되지 않았어요. Vercel → Settings → Environment Variables 에서 추가해 주세요." },
      { status: 500 },
    );
  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 600));
    return Response.json({ error: "비밀번호가 맞지 않아요." }, { status: 401 });
  }
  (await cookies()).set(ADMIN_COOKIE, makeToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 12 * 60 * 60,
  });
  return Response.json({ ok: true, store: hasStore() });
}

/** 로그아웃 */
export async function DELETE() {
  (await cookies()).delete(ADMIN_COOKIE);
  return Response.json({ ok: true });
}
