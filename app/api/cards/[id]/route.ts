import { connection } from "next/server";
import { errorResponse, requireUser } from "@/lib/serverAuth";
import { deleteCard, getCard } from "@/lib/store";

/** 보관한 포토카드 상세 (결과창 재조회용) */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  try {
    const u = await requireUser(req);
    const { id } = await params;
    const card = await getCard(u.uid, id);
    if (!card) return Response.json({ error: "카드를 찾지 못했어요." }, { status: 404 });
    return Response.json({ card }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}

/** 보관함에서 삭제 */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const u = await requireUser(req);
    const { id } = await params;
    if (!(await deleteCard(u.uid, id))) return Response.json({ error: "카드를 찾지 못했어요." }, { status: 404 });
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
