/** 결과 화면에 보여 줄 아이돌 프로필 (텍스트 모델이 JSON 으로 만들어요) */
export type IdolProfile = {
  subject: "person" | "animal" | "none";
  /** 그룹명(그룹) 또는 활동명(솔로) */
  actName: string;
  actNameEn: string;
  /** 그룹일 때 멤버 활동명, 솔로면 actName 과 같게 */
  stageName: string;
  /** 한 줄 캐치프레이즈 */
  tagline: string;
  /** 팀/솔로 인사말 예: "둘! 셋! 안녕하세요, ○○입니다!" */
  greeting: string;
  agency: string;
  concept: { title: string; desc: string };
  position: { title: string; desc: string };
  moe: { emoji: string; name: string; desc: string };
  personality: { keywords: string[]; desc: string };
  charmPoints: string[];
  songs: { title: string; kind: string; desc: string }[];
  ranking: { headline: string; details: string[] };
  rival: { name: string; desc: string };
  fandom: { name: string; colorName: string; colorHex: string; lightstick: string };
  /** 팬들이 남긴 한마디 */
  fanComment: string;
  /** 이미지 프롬프트용 (영어) */
  visual: { outfit: string; hairMakeup: string; pose: string };
};

export const PROFILE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    subject: { type: "string", enum: ["person", "animal", "none"] },
    actName: { type: "string" },
    actNameEn: { type: "string" },
    stageName: { type: "string" },
    tagline: { type: "string" },
    greeting: { type: "string" },
    agency: { type: "string" },
    concept: {
      type: "object",
      additionalProperties: false,
      properties: { title: { type: "string" }, desc: { type: "string" } },
      required: ["title", "desc"],
    },
    position: {
      type: "object",
      additionalProperties: false,
      properties: { title: { type: "string" }, desc: { type: "string" } },
      required: ["title", "desc"],
    },
    moe: {
      type: "object",
      additionalProperties: false,
      properties: { emoji: { type: "string" }, name: { type: "string" }, desc: { type: "string" } },
      required: ["emoji", "name", "desc"],
    },
    personality: {
      type: "object",
      additionalProperties: false,
      properties: {
        keywords: { type: "array", items: { type: "string" } },
        desc: { type: "string" },
      },
      required: ["keywords", "desc"],
    },
    charmPoints: { type: "array", items: { type: "string" } },
    songs: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: { title: { type: "string" }, kind: { type: "string" }, desc: { type: "string" } },
        required: ["title", "kind", "desc"],
      },
    },
    ranking: {
      type: "object",
      additionalProperties: false,
      properties: {
        headline: { type: "string" },
        details: { type: "array", items: { type: "string" } },
      },
      required: ["headline", "details"],
    },
    rival: {
      type: "object",
      additionalProperties: false,
      properties: { name: { type: "string" }, desc: { type: "string" } },
      required: ["name", "desc"],
    },
    fandom: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string" },
        colorName: { type: "string" },
        colorHex: { type: "string" },
        lightstick: { type: "string" },
      },
      required: ["name", "colorName", "colorHex", "lightstick"],
    },
    fanComment: { type: "string" },
    visual: {
      type: "object",
      additionalProperties: false,
      properties: {
        outfit: { type: "string" },
        hairMakeup: { type: "string" },
        pose: { type: "string" },
      },
      required: ["outfit", "hairMakeup", "pose"],
    },
  },
  required: [
    "subject",
    "actName",
    "actNameEn",
    "stageName",
    "tagline",
    "greeting",
    "agency",
    "concept",
    "position",
    "moe",
    "personality",
    "charmPoints",
    "songs",
    "ranking",
    "rival",
    "fandom",
    "fanComment",
    "visual",
  ],
} as const;
