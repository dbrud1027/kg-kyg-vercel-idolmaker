import { connection } from "next/server";
import { errorResponse, requireAdmin } from "@/lib/serverAuth";
import { clearResults, getResults, hasStore } from "@/lib/store";

export async function GET(req: Request) {
  await connection();
  try {
    await requireAdmin(req);
    return Response.json({ store: hasStore(), results: await getResults() }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}

/** 통계 전체 삭제 */
export async function DELETE(req: Request) {
  try {
    await requireAdmin(req);
    await clearResults();
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
