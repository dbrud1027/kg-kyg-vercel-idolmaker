import { errorResponse, isAdmin, requireUser } from "@/lib/serverAuth";
import { hasStore, MAX_CARDS, upsertUser } from "@/lib/store";

/** 로그인 직후 호출: 회원 정보를 저장하고 권한(관리자 여부)과 보관함 개수를 알려줘요. */
export async function POST(req: Request) {
  try {
    const u = await requireUser(req);
    if (!hasStore()) return Response.json({ user: u, isAdmin: false, cardCount: 0, maxCards: MAX_CARDS, store: false });
    const rec = await upsertUser({ uid: u.uid, email: u.email, name: u.name, photoURL: u.picture });
    return Response.json({ user: u, isAdmin: await isAdmin(u), cardCount: rec.cardCount ?? 0, maxCards: MAX_CARDS, store: true });
  } catch (err) {
    return errorResponse(err);
  }
}
