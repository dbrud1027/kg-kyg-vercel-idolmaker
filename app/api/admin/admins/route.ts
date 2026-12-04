import { connection } from "next/server";
import { errorResponse, requireAdmin } from "@/lib/serverAuth";
import { getAdminEmails, setAdminEmails } from "@/lib/store";

/** 관리자 이메일 목록 조회 */
export async function GET(req: Request) {
  await connection();
  try {
    await requireAdmin(req);
    return Response.json({ emails: await getAdminEmails() }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}

/** 관리자 이메일 목록 저장 (자기 자신은 빠지지 않게) */
export async function PUT(req: Request) {
  try {
    const me = await requireAdmin(req);
    const body = (await req.json().catch(() => null)) as { emails?: unknown } | null;
    const list = Array.isArray(body?.emails) ? body.emails.filter((e): e is string => typeof e === "string") : [];
    const emails = await setAdminEmails([...list, me.email]);
    return Response.json({ ok: true, emails });
  } catch (err) {
    return errorResponse(err);
  }
}
