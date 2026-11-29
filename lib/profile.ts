/** 결과 화면에 보여 줄 아이돌 프로필 (텍스트 모델이 JSON 으로 만들어요). 글은 짧게, 키워드 위주. */
export type IdolProfile = {
  subject: "person" | "animal" | "none";
  /** 그룹명(그룹) 또는 활동명(솔로) */
  actName: string;
  actNameEn: string;
  /** 그룹 멤버 활동명, 솔로면 actName 과 같게 */
  stageName: string;
  /** 속보 헤드라인 3개 (돌아가며 보여 줘요) */
  headlines: string[];
  greeting: string;
  agency: string;
  concept: { title: string; keywords: string[] };
  position: { title: string; killingPart: string };
  /** look: 모에화 캐릭터 이미지용 영어 설명 */
  moe: { emoji: string; name: string; look: string };
  personality: string[];
  charmPoints: { emoji: string; text: string }[];
  songs: { title: string; kind: string; desc: string }[];
  ranking: {
    chartName: string;
    /** 데뷔 후 8주간 주간 순위 (1~100, 작을수록 높음) */
    weekly: number[];
    stats: { label: string; value: string }[];
  };
  fandom: { name: string; colorName: string; colorHex: string; lightstick: string };
  fanComments: { nickname: string; text: string }[];
  /** 이미지 프롬프트용 (영어) */
  visual: { outfit: string; hairMakeup: string; pose: string; lightstick: string };
};

const str = { type: "string" } as const;
const strArr = { type: "array", items: str } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  additionalProperties: false,
  properties,
  required: Object.keys(properties),
});

export const PROFILE_SCHEMA = obj({
  subject: { type: "string", enum: ["person", "animal", "none"] },
  actName: str,
  actNameEn: str,
  stageName: str,
  headlines: strArr,
  greeting: str,
  agency: str,
  concept: obj({ title: str, keywords: strArr }),
  position: obj({ title: str, killingPart: str }),
  moe: obj({ emoji: str, name: str, look: str }),
  personality: strArr,
  charmPoints: { type: "array", items: obj({ emoji: str, text: str }) },
  songs: { type: "array", items: obj({ title: str, kind: str, desc: str }) },
  ranking: obj({
    chartName: str,
    weekly: { type: "array", items: { type: "integer" } },
    stats: { type: "array", items: obj({ label: str, value: str }) },
  }),
  fandom: obj({ name: str, colorName: str, colorHex: str, lightstick: str }),
  fanComments: { type: "array", items: obj({ nickname: str, text: str }) },
  visual: obj({ outfit: str, hairMakeup: str, pose: str, lightstick: str }),
});
