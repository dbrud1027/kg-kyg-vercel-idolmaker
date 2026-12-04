import { mockProfile } from "@/lib/mock";
import {
  buildImagePrompt,
  generateIdolImage,
  generateLightstick,
  generateMoe,
  generateProfile,
  UserFacingError,
} from "@/lib/openai";
import { resolveAnswers } from "@/lib/quiz";
import { checkRateLimit } from "@/lib/rateLimit";
import { getUser, type AuthUser } from "@/lib/serverAuth";
import { getQuestions, recordResult } from "@/lib/store";
import type { IdolProfile } from "@/lib/profile";
import type { ResolvedAnswers } from "@/lib/quiz";

// 이미지 생성은 1~2분 걸릴 수 있어요.
export const maxDuration = 300;

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      photo?: unknown;
      answers?: unknown;
      name?: unknown;
    } | null;

    const photo = typeof body?.photo === "string" ? body.photo : "";
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(photo))
      throw new UserFacingError("사진을 다시 올려 주세요.");
    if (photo.length * 0.75 > MAX_PHOTO_BYTES)
      throw new UserFacingError("사진 용량이 너무 커요. 다른 사진으로 시도해 주세요.");

    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 20) : "";
    if (!name) throw new UserFacingError("이름을 입력해 주세요.");

    const answers = resolveAnswers(await getQuestions(), body?.answers);
    if (!answers) throw new UserFacingError("질문이 바뀌었거나 답변이 올바르지 않아요. 처음부터 다시 해 주세요.");

    // 로컬 화면 확인용: 업로드한 사진을 그대로 결과 이미지로 보여 줘요.
    if (process.env.MOCK_DEBUT === "1" && process.env.NODE_ENV !== "production") {
      await new Promise((r) => setTimeout(r, 2500));
      await recordResult(toRecord(name, answers, mockProfile(name, answers.debut.id === "solo"), await getUser(req)));
      return Response.json({
        profile: mockProfile(name, answers.debut.id === "solo"),
        image: photo,
        lightstick: null,
        moe: null,
        concept: answers.concept.id,
        solo: answers.debut.id === "solo",
      });
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!checkRateLimit(ip))
      throw new UserFacingError("오늘 데뷔 신청이 너무 많았어요! 조금 쉬었다가 다시 해 주세요 🎤", 429);

    const input = { name, photo, answers };
    const profile = await generateProfile(input);
    if (profile.subject === "none")
      throw new UserFacingError("사진에서 얼굴을 찾지 못했어요. 사람이나 동물의 얼굴이 잘 보이는 사진으로 다시 올려 주세요!");

    // 무대 사진·응원봉·모에화 캐릭터를 동시에 만들어요. (응원봉·모에화는 실패해도 괜찮아요)
    const [image, lightstick, moe] = await Promise.all([
      generateIdolImage(buildImagePrompt(input, profile), photo),
      generateLightstick(profile),
      generateMoe(profile),
    ]);

    await recordResult(toRecord(name, answers, profile, await getUser(req)));

    // 이미지 프롬프트용 필드는 응답에서 빼요.
    const { visual: _visual, ...publicProfile } = profile;
    void _visual;
    return Response.json({ profile: publicProfile, image, lightstick, moe, concept: answers.concept.id, solo: answers.debut.id === "solo" });
  } catch (err) {
    if (err instanceof UserFacingError)
      return Response.json({ error: err.message }, { status: err.status });
    console.error("[debut]", err);
    return Response.json(
      { error: "데뷔 준비 중에 문제가 생겼어요. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }
}

/** 관리자 통계용 기록 (사진·이미지는 저장하지 않아요) */
function toRecord(name: string, answers: ResolvedAnswers, p: IdolProfile, user: AuthUser | null) {
  return {
    at: Date.now(),
    name,
    subject: p.subject,
    debut: answers.debut.id,
    concept: answers.concept.id,
    position: answers.position.id,
    personality: answers.personality.id,
    stage: answers.stage.id,
    actName: p.actName,
    actNameEn: p.actNameEn,
    stageName: p.stageName,
    positionTitle: p.position.title,
    conceptTitle: p.concept.title,
    fandomName: p.fandom.name,
    colorHex: p.fandom.colorHex,
    extras: answers.extras.map((e) => ({ question: e.question, answer: e.answer })),
    uid: user?.uid ?? null,
    loginType: user ? ("google" as const) : ("guest" as const),
  };
}
