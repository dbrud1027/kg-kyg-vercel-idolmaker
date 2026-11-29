import { isAdmin, unauthorized } from "@/lib/adminAuth";
import { validateQuestions } from "@/lib/quiz";
import { getQuestions, hasStore, resetQuestions, saveQuestions } from "@/lib/store";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return Response.json({ store: hasStore(), questions: await getQuestions() }, { headers: { "Cache-Control": "no-store" } });
}

/** 질문 목록 저장 */
export async function PUT(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = (await req.json().catch(() => null)) as { questions?: unknown } | null;
  const v = validateQuestions(body?.questions);
  if (!v.ok) return Response.json({ error: v.error }, { status: 400 });
  try {
    await saveQuestions(v.questions);
    return Response.json({ ok: true, questions: v.questions });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "저장하지 못했어요." }, { status: 500 });
  }
}

/** 기본 질문으로 되돌리기 */
export async function DELETE() {
  if (!(await isAdmin())) return unauthorized();
  try {
    await resetQuestions();
    return Response.json({ ok: true, questions: await getQuestions() });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "되돌리지 못했어요." }, { status: 500 });
  }
}
