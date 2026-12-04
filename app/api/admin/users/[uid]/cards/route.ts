import { connection } from "next/server";
import { errorResponse, requireAdmin } from "@/lib/serverAuth";
import { listCards } from "@/lib/store";

/** 특정 회원의 보관함 (관리자 모니터링용, 썸네일·요약만) */
export async function GET(req: Request, { params }: { params: Promise<{ uid: string }> }) {
  await connection();
  try {
    await requireAdmin(req);
    const { uid } = await params;
    return Response.json({ cards: await listCards(uid) }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}
