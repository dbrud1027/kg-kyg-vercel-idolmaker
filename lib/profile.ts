/** 결과 화면에 보여 줄 아이돌 프로필 (텍스트 모델이 JSON 으로 만들어요). 글은 짧게, 키워드 위주. */
export type IdolProfile = {
  subject: "person" | "animal" | "none";
  /** 그룹명(그룹) 또는 활동명(솔로) */
  actName: string;
  actNameEn: string;
  /** 그룹 멤버 활동명, 솔로면 actName 과 같게 */
  stageName: string;
  tagline: string;
  greeting: string;
  agency: string;
  concept: { title: string; keywords: string[] };
  position: { title: string; killingPart: string };
  moe: { emoji: string; name: string };
  personality: string[];
  charmPoints: string[];
  songs: { title: string; kind: string; desc: string }[];
  ranking: {
    chartName: string;
    /** 데뷔 후 8주간 주간 순위 (1~100, 작을수록 높음) */
    weekly: number[];
    stats: { label: string; value: string }[];
  };
  rival: { name: string; line: string };
  fandom: { name: string; colorName: string; colorHex: string; lightstick: string };
  fanComment: string;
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
  tagline: str,
  greeting: str,
  agency: str,
  concept: obj({ title: str, keywords: strArr }),
  position: obj({ title: str, killingPart: str }),
  moe: obj({ emoji: str, name: str }),
  personality: strArr,
  charmPoints: strArr,
  songs: { type: "array", items: obj({ title: str, kind: str, desc: str }) },
  ranking: obj({
    chartName: str,
    weekly: { type: "array", items: { type: "integer" } },
    stats: { type: "array", items: obj({ label: str, value: str }) },
  }),
  rival: obj({ name: str, line: str }),
  fandom: obj({ name: str, colorName: str, colorHex: str, lightstick: str }),
  fanComment: str,
  visual: obj({ outfit: str, hairMakeup: str, pose: str, lightstick: str }),
});
