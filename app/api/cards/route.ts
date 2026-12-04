import { connection } from "next/server";
import { errorResponse, requireUser } from "@/lib/serverAuth";
import { addCard, listCards, MAX_CARDS } from "@/lib/store";

/** 내 포토카드 보관함 목록 */
export async function GET(req: Request) {
  await connection();
  try {
    const u = await requireUser(req);
    return Response.json({ cards: await listCards(u.uid), maxCards: MAX_CARDS }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}

const isImg = (s: unknown, max: number) => typeof s === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(s) && s.length <= max;

/** 보관함에 저장 (Google 로그인 회원만, 최대 10장) */
export async function POST(req: Request) {
  try {
    const u = await requireUser(req);
    const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!b || typeof b.profile !== "object" || !b.profile) return Response.json({ error: "저장할 결과가 없어요." }, { status: 400 });
    // Firestore 문서 1MB 한도 안에 들어가도록 크기를 제한해요 (브라우저에서 미리 줄여서 보내요)
    if (!isImg(b.image, 760_000)) return Response.json({ error: "무대 사진이 너무 커요." }, { status: 400 });
    if (!isImg(b.thumb, 120_000)) return Response.json({ error: "썸네일이 올바르지 않아요." }, { status: 400 });
    if (b.lightstick != null && !isImg(b.lightstick, 110_000)) return Response.json({ error: "응원봉 이미지가 너무 커요." }, { status: 400 });
    if (b.moe != null && !isImg(b.moe, 110_000)) return Response.json({ error: "모에화 이미지가 너무 커요." }, { status: 400 });
    const res = await addCard(u.uid, {
      name: String(b.name ?? "").slice(0, 20),
      concept: String(b.concept ?? ""),
      solo: !!b.solo,
      profile: b.profile as Record<string, unknown>,
      thumb: b.thumb as string,
      image: b.image as string,
      lightstick: (b.lightstick as string | null) ?? null,
      moe: (b.moe as string | null) ?? null,
    });
    return Response.json({ ok: true, ...res, maxCards: MAX_CARDS });
  } catch (err) {
    return errorResponse(err, "보관함에 저장하지 못했어요.");
  }
}
