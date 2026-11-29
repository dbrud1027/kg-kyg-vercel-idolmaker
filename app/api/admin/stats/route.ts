import { isAdmin, unauthorized } from "@/lib/adminAuth";
import { clearResults, getResults, hasStore } from "@/lib/store";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const results = await getResults();
  return Response.json({ store: hasStore(), results }, { headers: { "Cache-Control": "no-store" } });
}

/** 통계 전체 삭제 */
export async function DELETE() {
  if (!(await isAdmin())) return unauthorized();
  try {
    await clearResults();
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "삭제하지 못했어요." }, { status: 500 });
  }
}
