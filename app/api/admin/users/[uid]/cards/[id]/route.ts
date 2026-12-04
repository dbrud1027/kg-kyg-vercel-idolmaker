import { errorResponse, requireAdmin } from "@/lib/serverAuth";
import { deleteCard } from "@/lib/store";

/** 관리자가 회원의 카드를 삭제 (부적절한 이미지 정리용) */
export async function DELETE(req: Request, { params }: { params: Promise<{ uid: string; id: string }> }) {
  try {
    await requireAdmin(req);
    const { uid, id } = await params;
    if (!(await deleteCard(uid, id))) return Response.json({ error: "카드를 찾지 못했어요." }, { status: 404 });
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
