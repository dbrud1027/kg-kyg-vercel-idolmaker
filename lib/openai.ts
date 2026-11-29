import OpenAI, { toFile } from "openai";
import { PROFILE_SCHEMA, type IdolProfile } from "./profile";
import type { Option, QuestionId } from "./quiz";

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
  answers: Record<QuestionId, Option>;
};

const PROFILE_INSTRUCTIONS = `
너는 K-pop 기획사의 수석 A&R 겸 나무위키 아이돌 문서 작성자야.
사용자의 사진(분위기 참고용)과 심리테스트 답변을 보고, "이 사람이 진짜 아이돌이었다면 이런 사람이었겠다" 싶은 가상의 아이돌 프로필을 만든다.

규칙
- 모든 텍스트는 자연스러운 한국어(고유명사·곡 제목은 영어/한국어 자유). 팬 커뮤니티·기사 말투를 섞어 생생하고 재치 있게.
- 실존 아이돌·그룹·기획사·차트 프로그램의 이름은 절대 쓰지 말고 전부 새로 지어낸다. (예: 라이벌 그룹, 소속사도 가상)
- 사진 속 인물이 누구인지 추정하거나 언급하지 않는다. 외모는 분위기(인상·스타일) 정도로만 참고하고, 외모를 깎아내리는 말은 하지 않는다.
- subject: 사진의 주인공이 사람이면 person, 동물이면 animal, 사람/동물이 뚜렷하지 않으면 none.
  동물이면 그 동물이 진짜 아이돌로 데뷔했다는 설정으로 귀엽게 쓴다 (예: 강아지 메인댄서).
- actName: 그룹이면 새로 지은 그룹명(한글 표기), 솔로면 활동명. actNameEn 은 영문 표기(대문자 로고 느낌).
- stageName: 그룹 멤버로서의 활동명(본명과 다르게, 짧고 부르기 쉬운 이름). 솔로면 actName 과 같게.
- tagline: 데뷔 기사 헤드라인 같은 한 줄 (25자 내외).
- greeting: 팀/솔로 공식 인사말. 그룹이면 "둘! 셋!" 같은 구호 포함.
- agency: 가상의 소속사 이름 (○○엔터테인먼트 등).
- concept.title: 컨셉 이름(10자 내외), desc: 2~3문장.
- position.title: 예 "리더 · 메인댄서" 처럼 1~2개, desc: 무대 위에서의 역할과 킬링파트 2~3문장.
- moe: 성격과 외모 분위기에 어울리는 동물/사물 모에화 캐릭터. emoji 1개, name(예: "말랑 토깽이"), desc 1~2문장.
- personality.keywords: 성격 키워드 3개(#없이 짧게), desc: 무대 위/아래 갭 등 2~3문장.
- charmPoints: 입덕 포인트 정확히 3개, 각 한 문장. 팬들이 "여기서 치였다" 할 만한 구체적인 장면으로.
- songs: 최근 발매곡 정확히 3개. kind 는 "타이틀곡", "수록곡", "선공개곡", "OST" 중에서. desc 는 장르·분위기·포인트 안무를 한 문장으로.
- ranking.headline: 인기 순위 한 줄 (예: "가상 음원차트 '스타멜로' 주간 1위"), details: 성적·기록 3개 (가상의 차트·투표·조회수).
- rival: 가상의 라이벌 그룹/솔로 이름과 라이벌 구도 설명 1~2문장 (훈훈하게).
- fandom: 팬덤명, 공식 컬러 이름과 #RRGGBB, 응원봉 모양 한 문장.
- fanComment: 팬이 커뮤니티에 남겼을 법한 짧은 한마디.
- visual: 이미지 생성에 쓸 영어 설명. 컨셉·무대 장소에 맞춰 구체적으로.
  outfit: 무대 의상(소재·색·액세서리). hairMakeup: 헤어 스타일링과 메이크업 (동물이면 털 손질·작은 액세서리).
  pose: 무대 위 한 장면의 자세와 표정. 얼굴이 정면에 가깝게 잘 보이는 자세로.
`.trim();

/** 1단계: 사진과 답변으로 아이돌 프로필(텍스트)을 만들어요. */
export async function generateProfile({ name, photo, answers }: DebutInput): Promise<IdolProfile> {
  const brief = [
    `본명(또는 닉네임): ${name}`,
    `데뷔 형태: ${answers.debut.label} (${answers.debut.en})`,
    `앨범 컨셉: ${answers.concept.label}`,
    `포지션/무기: ${answers.position.label}`,
    `성격: ${answers.personality.label}`,
    `데뷔 무대: ${answers.stage.label}`,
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

  const profile = JSON.parse(res.output_text) as IdolProfile;
  if (!/^#[0-9a-fA-F]{6}$/.test(profile.fandom.colorHex)) profile.fandom.colorHex = "#9B8CFF";
  profile.charmPoints = profile.charmPoints.slice(0, 3);
  profile.songs = profile.songs.slice(0, 3);
  profile.personality.keywords = profile.personality.keywords.slice(0, 3);
  return profile;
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

ROLE: ${answers.debut.en}, ${answers.position.en}. Personality vibe: ${answers.personality.en}.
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
