/**
 * 아이돌 메이커 질문지 — 보편적인 심리테스트 문항.
 * 사용자는 일상 상황에 대한 답만 고르고, 각 답이 어떤 아이돌 설정으로 이어지는지는 숨겨져 있어요.
 *  - `meaning`: 프로필 작성 모델에게 넘기는 한국어 의미 (화면에는 안 보여요)
 *  - `en` / `enSolo`: 이미지 프롬프트용 영어 설명
 */

export type Option = {
  id: string;
  label: string;
  meaning: string;
  en: string;
  enSolo?: string;
};

export type QuestionId = "debut" | "concept" | "position" | "personality" | "stage";
export type Answers = Record<QuestionId, string>;

export type Question = {
  id: QuestionId;
  title: string;
  options: Option[];
};

export const QUESTIONS: Question[] = [
  {
    id: "debut",
    title: "어려운 과제가 주어졌다.\n나는 어떻게 해결할까?",
    options: [
      {
        id: "group",
        label: "여럿이 머리를 맞대야 답이 나오지! 같이 헤쳐 나가는 게 좋아",
        meaning: "그룹 아이돌 (함께할 때 빛나는 타입)",
        en: "a member of a K-pop idol group",
      },
      {
        id: "group",
        label: "역할을 나눠서 각자 잘하는 걸 맡으면 최고의 결과가 나와",
        meaning: "그룹 아이돌 (팀워크형)",
        en: "a member of a K-pop idol group",
      },
      {
        id: "solo",
        label: "혼자 집중해야 속도도 나고 결과도 내 스타일대로 나와",
        meaning: "솔로 아티스트 (혼자 무대를 채우는 타입)",
        en: "a K-pop solo artist",
      },
      {
        id: "solo",
        label: "일단 내 방식대로 끝까지 밀어붙여 본다",
        meaning: "솔로 아티스트 (자기 색이 뚜렷한 타입)",
        en: "a K-pop solo artist",
      },
    ],
  },
  {
    id: "concept",
    title: "갑자기 생긴 3일의 휴가!\n가장 끌리는 여행지는?",
    options: [
      {
        id: "teen",
        label: "파도 소리 들리는 여름 바닷가",
        meaning: "청량 하이틴 컨셉",
        en: "fresh, sparkling summer high-teen concept: preppy school-inspired stage outfits, mint/sky-blue and white palette, bright sunny stage",
      },
      {
        id: "cute",
        label: "예쁜 디저트 카페 투어",
        meaning: "러블리 큐트 컨셉",
        en: "lovely, cute concept: ribbons, frills and heart details, pastel pink and cream palette, sweet glossy makeup",
      },
      {
        id: "kitsch",
        label: "빈티지 소품샵과 오락실 골목",
        meaning: "키치 Y2K 컨셉",
        en: "kitsch Y2K concept: playful mismatched colorful outfits, chrome and glitter accessories, bold candy colors",
      },
      {
        id: "dark",
        label: "비 오는 밤, 네온 가득한 도시",
        meaning: "다크 카리스마 컨셉",
        en: "dark charismatic concept: black leather and harness details, silver chains, smoky makeup, dramatic red and black lighting",
      },
      {
        id: "crush",
        label: "음악이 쾅쾅 울리는 스트릿 페스티벌",
        meaning: "걸크러시·힙합 컨셉",
        en: "confident hip-hop street concept: oversized streetwear and cargo pieces, layered chains, bold neon graffiti stage",
      },
      {
        id: "dreamy",
        label: "별이 쏟아지는 사막 캠핑",
        meaning: "몽환 판타지 컨셉",
        en: "dreamy fantasy concept: ethereal sheer and pearl-embellished outfits, soft lavender and silver palette, starlight and mist on stage",
      },
    ],
  },
  {
    id: "position",
    title: "친구들이랑 노래방에 갔다.\n나는 주로?",
    options: [
      {
        id: "leader",
        label: "방 잡고 시간 체크하고, 다들 한 곡씩 부르게 챙긴다",
        meaning: "리더 (솔로라면 무대를 직접 이끄는 올라운더)",
        en: "the leader",
        enSolo: "an all-rounder who leads every part of their own stage",
      },
      {
        id: "vocal",
        label: "고음 나오는 곡은 무조건 내 차례",
        meaning: "메인보컬",
        en: "the main vocalist",
        enSolo: "a powerhouse vocalist",
      },
      {
        id: "dancer",
        label: "노래보다 안무 따라 하는 게 더 신난다",
        meaning: "메인댄서",
        en: "the main dancer",
        enSolo: "a performance-focused dancer",
      },
      {
        id: "rapper",
        label: "빠른 랩 파트를 기가 막히게 소화한다",
        meaning: "메인래퍼",
        en: "the main rapper",
        enSolo: "a rapper and self-producer",
      },
      {
        id: "visual",
        label: "노래는 몰라도 사진은 내가 제일 잘 나온다",
        meaning: "비주얼·센터",
        en: "the visual and center",
        enSolo: "a visual-centric artist",
      },
      {
        id: "maknae",
        label: "탬버린 흔들며 분위기 띄우는 귀염둥이",
        meaning: "막내 (솔로라면 사랑스러운 매력 담당)",
        en: "the youngest member (maknae)",
        enSolo: "a charming, playful artist",
      },
    ],
  },
  {
    id: "personality",
    title: "단톡방에 메시지가 300개 쌓였다.\n나는?",
    options: [
      {
        id: "bright",
        label: "이미 그중 100개는 내가 보낸 거다",
        meaning: "쉬지 않고 떠드는 분위기 메이커",
        en: "bright, energetic mood-maker",
      },
      {
        id: "shy",
        label: "조용히 다 읽고… 이모티콘 하나 보낸다",
        meaning: "평소엔 수줍지만 무대에선 돌변하는 타입",
        en: "shy off stage, but transforms completely on stage",
      },
      {
        id: "chic",
        label: "필요한 말만 짧게. 'ㅇㅋ'",
        meaning: "시크하지만 알고 보면 츤데레",
        en: "chic and reserved, secretly warm-hearted",
      },
      {
        id: "quirky",
        label: "흐름 끊고 갑자기 웃긴 짤 투척",
        meaning: "엉뚱한 4차원",
        en: "quirky, unpredictable free spirit",
      },
      {
        id: "caring",
        label: "누가 아프다는 말에 바로 약 챙겨 줄 사람 찾는다",
        meaning: "다정하게 모두를 챙기는 타입",
        en: "warm, caring person who looks after everyone",
      },
    ],
  },
  {
    id: "stage",
    title: "생각만 해도\n가장 가슴 뛰는 순간은?",
    options: [
      {
        id: "stadium",
        label: "수만 명이 내 이름을 한목소리로 부를 때",
        meaning: "월드투어 스타디움 콘서트가 데뷔 무대",
        en: "a world-tour stadium concert stage, an endless sea of glowing lightsticks behind, massive spotlights",
      },
      {
        id: "awards",
        label: "모두의 박수 속에서 트로피를 들어 올릴 때",
        meaning: "연말 시상식 특별 무대가 데뷔 무대",
        en: "a grand year-end awards show stage with pyrotechnics, golden lights and huge production",
      },
      {
        id: "mv",
        label: "영화 같은 장면 속 주인공이 됐을 때",
        meaning: "뮤직비디오 세트가 데뷔 무대",
        en: "a cinematic music video set with dramatic art-directed lighting and props",
      },
      {
        id: "musicshow",
        label: "매주 보던 TV 프로그램에 내가 나올 때",
        meaning: "음악방송 무대가 데뷔 무대",
        en: "a weekly TV music show stage with LED screens, colorful spotlights and confetti",
      },
    ],
  },
];

export const QUESTION_COUNT = QUESTIONS.length;

/** 답변은 질문별 선택지 '번호'로 주고받아요 (같은 id 를 가진 선택지가 있어서) */
export type AnswerIndexes = Record<QuestionId, number>;

/** 답변을 검증하고 선택지 객체로 바꿔요. 잘못되면 null */
export function resolveAnswers(raw: unknown): Record<QuestionId, Option> | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Partial<Record<QuestionId, unknown>>;
  const out: Partial<Record<QuestionId, Option>> = {};
  for (const q of QUESTIONS) {
    const idx = a[q.id];
    const opt = typeof idx === "number" ? q.options[idx] : undefined;
    if (!opt) return null;
    out[q.id] = opt;
  }
  return out as Record<QuestionId, Option>;
}
