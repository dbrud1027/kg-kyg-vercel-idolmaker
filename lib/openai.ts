import OpenAI, { toFile } from "openai";
import { PROFILE_SCHEMA, type IdolProfile } from "./profile";
import type { ResolvedAnswers } from "./quiz";

export const TEXT_MODEL = process.env.OPENAI_TEXT_MODEL || "gpt-5.4-mini";
export const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-2.5-sunburst";
const IMAGE_QUALITY = (process.env.OPENAI_IMAGE_QUALITY || "medium") as
  | "low"
  | "medium"
  | "high"
  | "xhigh"
  | "max";

/** 사용자에게 그대로 보여 줘도 되는 오류 */
export class UserFacingError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!process.env.OPENAI_API_KEY)
    throw new UserFacingError(
      "서버에 OPENAI_API_KEY 가 설정되지 않았어요. 로컬은 .env.local, Vercel은 Settings → Environment Variables를 확인해 주세요.",
      500,
    );
  client ??= new OpenAI();
  return client;
}

export type DebutInput = {
  name: string;
  photo: string;
  answers: ResolvedAnswers;
};

const PROFILE_INSTRUCTIONS = `
너는 K-pop 기획사의 수석 A&R이야. 사용자의 사진(분위기 참고용)과 심리테스트 결과를 보고,
"이 사람이 진짜 아이돌이었다면 이런 사람이었겠다" 싶은 가상의 아이돌 프로필을 만든다.
결과 화면은 이미지·키워드 위주라서 모든 문장은 아주 짧게 쓴다. 설명문 금지, 팬 커뮤니티 말투로 재치 있게.

규칙
- 한국어로 쓴다(곡 제목·영문 표기는 영어 가능).
- 실존 아이돌·그룹·기획사·음원차트·방송사 이름은 절대 쓰지 말고 전부 새로 지어낸다.
- 사진 속 인물이 누구인지 추정·언급하지 않는다. 외모는 분위기만 참고하고, 깎아내리는 말은 하지 않는다.
- subject: 사진 주인공이 사람이면 person, 동물이면 animal, 뚜렷하지 않으면 none.
  동물이면 그 동물이 진짜 아이돌로 데뷔했다는 설정으로 귀엽게 쓴다.
- actName: 그룹이면 새로 지은 그룹명(한글), 솔로면 활동명. actNameEn: 영문 로고 표기(대문자).
- stageName: 그룹 멤버 활동명(본명과 다르게, 2~3글자). 솔로면 actName 과 같게.
- headlines: 연예 뉴스 속보 헤드라인 정확히 3개, 각 22자 이내. 데뷔·성적·미담·화제 장면 등 서로 다른 내용으로.
- greeting: 공식 인사 구호 (25자 이내). 그룹이면 "둘! 셋!" 으로 시작, 솔로면 "둘! 셋!" 없이 혼자 하는 인사.
- agency: 가상 소속사 이름.
- concept.title: 컨셉 이름(8자 이내). concept.keywords: 컨셉 키워드 정확히 3개(각 6자 이내).
- position.title: 예 "리더 · 메인댄서" (솔로면 "올라운더" 같은 강점). position.killingPart: 킬링파트 한 줄(18자 이내).
- moe: 성격·분위기에 어울리는 동물 모에화 캐릭터. emoji 1개 + name(예: "말랑 토깽이", 8자 이내).
  moe.look(영어): 캐릭터 이미지용 묘사 — 동물 종류, 털 색(팬덤 컬러를 포인트로), 작은 소품 1개(예: "a white bunny with a mint ribbon holding a tiny microphone").
- personality: 성격 키워드 정확히 3개(각 6자 이내, # 없이).
- charmPoints: 입덕 포인트 정확히 3개. text 는 18자 이내의 구체적인 장면(예: "엔딩 요정 때 터진 웃음"), emoji 는 그 장면을 나타내는 이모지 1개.
- songs: 최근 발매곡 정확히 3개. kind 는 "타이틀곡", "수록곡", "선공개곡", "OST" 중. desc 는 장르·포인트 안무 한 문장(35자 이내).
- ranking.chartName: 가상 음원차트 이름. ranking.weekly: 데뷔 후 8주 주간 순위 정확히 8개(1~100 정수, 점점 오르는 흐름, 최고 순위는 1~10위).
  ranking.stats: 성적 정확히 3개, label 6자 이내(예: "음방 1위"), value 짧게(예: "3관왕", "2,800만 뷰").
- fandom: 팬덤명, 공식 컬러 이름과 #RRGGBB(컨셉과 어울리게, 흰색·검정 같은 무채색은 피함), lightstick: 응원봉 모양을 한국어로 한 줄(20자 이내, 예: "구름 모양 민트 응원봉").
- fanComments: 라이브 채팅에 올라온 팬 반응 정확히 6개. nickname 은 익명 팬 닉네임(예: "하랑이밥줘", 8자 이내), text 는 실제 SNS 글처럼 생생하게(30자 이내, ㅠㅠ·ㅋㅋ·이모지 자유). 서로 다른 말투로.
- visual(영어, 이미지 생성용): 컨셉·무대에 맞춰 구체적으로.
  outfit: 무대 의상(소재·색·액세서리). hairMakeup: 헤어·메이크업(동물이면 털 손질·작은 액세서리).
  pose: 무대 위 자세와 표정, 얼굴이 정면에 가깝게 잘 보이게.
  lightstick: 이 팬덤의 공식 응원봉 디자인(머리 부분 모양·소재·장식, 공식 컬러 반영).
`.trim();

/** 1단계: 사진과 답변으로 아이돌 프로필(텍스트)을 만들어요. */
export async function generateProfile({ name, photo, answers }: DebutInput): Promise<IdolProfile> {
  const brief = [
    `본명(또는 닉네임): ${name}`,
    "심리테스트 결과",
    `- 데뷔 형태: ${answers.debut.meaning}`,
    `- 컨셉: ${answers.concept.meaning}`,
    `- 포지션: ${answers.position.meaning}`,
    `- 성격: ${answers.personality.meaning}`,
    `- 데뷔 무대: ${answers.stage.meaning}`,
    ...(answers.extras.length
      ? ["추가 문항 (성격·입덕 포인트·모에화 등에 참고)", ...answers.extras.map((e) => `- ${e.question} → ${e.answer} (${e.meaning})`)]
      : []),
  ].join("\n");

  const res = await getClient().responses.create({
    model: TEXT_MODEL,
    instructions: PROFILE_INSTRUCTIONS,
    input: [
      {
        role: "user",
        content: [
          { type: "input_text", text: brief },
          { type: "input_image", image_url: photo, detail: "low" },
        ],
      },
    ],
    text: {
      format: { type: "json_schema", name: "idol_profile", strict: true, schema: PROFILE_SCHEMA },
    },
  });

  const p = JSON.parse(res.output_text) as IdolProfile;
  if (!/^#[0-9a-fA-F]{6}$/.test(p.fandom.colorHex)) p.fandom.colorHex = "#9B8CFF";
  p.charmPoints = p.charmPoints.slice(0, 3);
  p.headlines = p.headlines.slice(0, 3);
  p.fanComments = p.fanComments.slice(0, 6);
  p.songs = p.songs.slice(0, 3);
  p.personality = p.personality.slice(0, 3);
  p.concept.keywords = p.concept.keywords.slice(0, 3);
  p.ranking.stats = p.ranking.stats.slice(0, 3);
  p.ranking.weekly = p.ranking.weekly.slice(0, 8).map((n) => Math.min(100, Math.max(1, Math.round(n))));
  return p;
}

/** 이미지 프롬프트: 얼굴은 그대로, 의상·메이크업·조명·무대만 아이돌로 */
export function buildImagePrompt(input: DebutInput, profile: IdolProfile): string {
  const { answers } = input;
  const isAnimal = profile.subject === "animal";
  const isSolo = answers.debut.id === "solo";

  const identity = isAnimal
    ? `The subject of the input photo is an animal. Keep it the EXACT same animal: same species, breed, face, eye shape, fur color, fur pattern and markings, so the owner instantly recognizes their pet. Keep natural animal anatomy (do not turn it into a human or a mascot costume). Dress it in a tiny custom-fitted idol stage outfit as if it were a real K-pop star performing.`
    : `Use the person in the input photo as the EXACT same person. Preserve their facial identity precisely: face shape, eyes, eyelids, eyebrows, nose, lips, jawline, skin tone, moles and age. Do not beautify the face into someone else, do not change ethnicity or facial proportions — only add professional stage makeup on top of their real face. Hairstyle may be restyled for the stage, but the face must stay recognizably theirs.`;

  return `
Transform the input photo into a high-end K-pop idol stage photo, like an official press photo or fancam still of a top-tier ${isSolo ? "solo artist" : "idol group member"} performing live.

IDENTITY (most important): ${identity}

ROLE: ${answers.debut.en}, ${isSolo ? (answers.position.enSolo ?? answers.position.en) : answers.position.en}. Personality vibe: ${answers.personality.en}.
CONCEPT: ${answers.concept.en}.
OUTFIT: ${profile.visual.outfit}. Luxurious, detailed, professionally styled K-pop stage costume with idol-level accessories, in-ear monitor visible.
HAIR & MAKEUP: ${profile.visual.hairMakeup}. Glossy, flawless idol stage makeup with subtle shimmer.
POSE & EXPRESSION: ${profile.visual.pose}. The face is clearly visible, facing mostly toward the camera, in sharp focus.
STAGE: ${answers.stage.en}. Accent color ${profile.fandom.colorName} (${profile.fandom.colorHex}) in lights and details.
${isSolo ? "Only this one performer is in focus; no other people." : "Other group members may appear only as blurred silhouettes in the background; the subject is the clear center."}

PHOTOGRAPHY: vertical 2:3 composition from about the waist or knees up, cinematic concert lighting with colored spotlights, rim light, haze, lens flare and sparkling bokeh, shot on a professional telephoto lens, ultra detailed, photorealistic, magazine-quality color grading.
Do not add any text, letters, logos or watermarks.
`.trim();
}

/** 2단계: 사용자 사진을 넣어 아이돌 무대 사진을 만들고 data URL 로 돌려줘요. */
export async function generateIdolImage(prompt: string, photoDataUrl: string): Promise<string> {
  try {
    const [, mime, b64Photo] = photoDataUrl.match(/^data:(image\/\w+);base64,(.+)$/) ?? [];
    const photo = await toFile(Buffer.from(b64Photo ?? "", "base64"), `photo.${mime?.split("/")[1] ?? "jpg"}`, {
      type: mime ?? "image/jpeg",
    });
    const res = await getClient().images.edit({
      model: IMAGE_MODEL,
      image: photo,
      prompt,
      size: "1024x1536",
      quality: IMAGE_QUALITY,
      output_format: "jpeg",
      output_compression: 88,
      n: 1,
    });
    const b64 = res.data?.[0]?.b64_json;
    if (!b64) throw new Error("이미지 데이터가 비어 있어요.");
    return `data:image/jpeg;base64,${b64}`;
  } catch (err) {
    if (err instanceof OpenAI.APIError && err.code === "moderation_blocked")
      throw new UserFacingError("이미지 생성이 정책상 거절됐어요. 다른 사진으로 다시 시도해 주세요.");
    throw err;
  }
}

/** 팬덤 공식 응원봉 이미지 (투명 배경). 실패해도 결과는 보여 줄 수 있게 null 을 돌려줘요. */
export async function generateLightstick(profile: IdolProfile): Promise<string | null> {
  try {
    const res = await getClient().images.generate({
      model: IMAGE_MODEL,
      prompt: `Official K-pop fandom lightstick product shot. Design: ${profile.visual.lightstick}. Main color ${profile.fandom.colorName} (${profile.fandom.colorHex}), glowing softly from inside. A single lightstick standing upright, centered, whole object visible, slight three-quarter angle, glossy plastic and acrylic materials, cute premium merchandise design, clean studio product render. Transparent background, no hands, no text, no logos.`,
      size: "1024x1024",
      quality: "low",
      background: "transparent",
      output_format: "webp",
      output_compression: 85,
      n: 1,
    });
    const b64 = res.data?.[0]?.b64_json;
    return b64 ? `data:image/webp;base64,${b64}` : null;
  } catch (err) {
    console.error("[lightstick]", err);
    return null;
  }
}

/** 모에화 캐릭터 이미지 (심플한 2D 콩눈 동물, 투명 배경). 실패하면 null. */
export async function generateMoe(profile: IdolProfile): Promise<string | null> {
  try {
    const res = await getClient().images.generate({
      model: IMAGE_MODEL,
      prompt: `A simple, cute 2D character sticker: ${profile.moe.look}. Chibi proportions with a big round head, tiny body, small bean-shaped solid black dot eyes, soft pink blush, tiny mouth. Flat pastel colors with ${profile.fandom.colorName} (${profile.fandom.colorHex}) as the accent color, clean thick dark outline, minimal details, hand-drawn doodle feel. Single character, centered, full body, front-facing. Transparent background, no text.`,
      size: "1024x1024",
      quality: "low",
      background: "transparent",
      output_format: "webp",
      output_compression: 85,
      n: 1,
    });
    const b64 = res.data?.[0]?.b64_json;
    return b64 ? `data:image/webp;base64,${b64}` : null;
  } catch (err) {
    console.error("[moe]", err);
    return null;
  }
}
