import { checkAdminPassword, errorResponse, requireUser } from "@/lib/serverAuth";
import { getAdminEmails, setAdminEmails } from "@/lib/store";

/** 첫 관리자 등록: Google 로그인한 상태에서 ADMIN_PASSWORD 를 입력하면 이 계정을 관리자로 추가해요. */
export async function POST(req: Request) {
  try {
    const u = await requireUser(req);
    const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
    if (!checkAdminPassword(typeof body?.password === "string" ? body.password : "")) {
      await new Promise((r) => setTimeout(r, 600));
      return Response.json({ error: "관리자 비밀번호가 맞지 않아요." }, { status: 403 });
    }
    const emails = await setAdminEmails([...(await getAdminEmails()), u.email]);
    return Response.json({ ok: true, emails });
  } catch (err) {
    return errorResponse(err);
  }
}
