import { connection } from "next/server";
import { errorResponse, requireAdmin } from "@/lib/serverAuth";
import { clearResults, getResults, hasStore, listUsers } from "@/lib/store";

export async function GET(req: Request) {
  await connection();
  try {
    await requireAdmin(req);
    const [results, users] = await Promise.all([getResults(), listUsers()]);
    const emailOf = new Map(users.map((u) => [u.uid, u.email]));
    const withEmail = results.map((r) => (r.uid ? { ...r, email: emailOf.get(r.uid) ?? "" } : r));
    return Response.json({ store: hasStore(), results: withEmail }, { headers: { "Cache-Control": "no-store" } });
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
