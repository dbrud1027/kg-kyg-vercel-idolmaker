import { connection } from "next/server";
import { validateQuestions } from "@/lib/quiz";
import { errorResponse, requireAdmin } from "@/lib/serverAuth";
import { getQuestions, hasStore, resetQuestions, saveQuestions } from "@/lib/store";

export async function GET(req: Request) {
  await connection();
  try {
    await requireAdmin(req);
    return Response.json({ store: hasStore(), questions: await getQuestions() }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}

/** 질문 목록 저장 */
export async function PUT(req: Request) {
  try {
    await requireAdmin(req);
    const body = (await req.json().catch(() => null)) as { questions?: unknown } | null;
    const v = validateQuestions(body?.questions);
    if (!v.ok) return Response.json({ error: v.error }, { status: 400 });
    await saveQuestions(v.questions);
    return Response.json({ ok: true, questions: v.questions });
  } catch (err) {
    return errorResponse(err);
  }
}

/** 기본 질문으로 되돌리기 */
export async function DELETE(req: Request) {
  try {
    await requireAdmin(req);
    await resetQuestions();
    return Response.json({ ok: true, questions: await getQuestions() });
  } catch (err) {
    return errorResponse(err);
  }
}
