/**
 * 아이돌 메이커 질문지.
 * 각 선택지의 `en` 은 이미지/프로필 생성 프롬프트에 그대로 들어가는 설명이에요.
 */

export type Option = {
  id: string;
  emoji: string;
  label: string;
  /** 프롬프트용 영어 설명 */
  en: string;
};

export type Question = {
  id: QuestionId;
  title: string;
  sub?: string;
  options: Option[];
};

export type QuestionId = "debut" | "concept" | "position" | "personality" | "stage";
export type Answers = Record<QuestionId, string>;

export const DEBUT: Question = {
  id: "debut",
  title: "연습생 5년 차, 드디어 데뷔 확정!\n대표님이 부르더니 이렇게 말한다",
  options: [
    { id: "group", emoji: "👯", label: "\"너는 그룹의 한 조각이 될 거야. 멤버들이랑 같이 빛나 봐!\"", en: "a member of a K-pop idol group" },
    { id: "solo", emoji: "🎤", label: "\"무대는 오직 너 혼자. 솔로로 간다.\"", en: "a K-pop solo artist" },
  ],
};

export const CONCEPT: Question = {
  id: "concept",
  title: "데뷔 앨범 컨셉 회의 날,\n내가 화이트보드에 적은 단어는?",
  options: [
    { id: "teen", emoji: "🫧", label: "청량 하이틴 — 교복, 여름, 첫사랑", en: "fresh, sparkling summer high-teen concept: preppy school-inspired stage outfits, mint/sky-blue and white palette, bright sunny stage" },
    { id: "cute", emoji: "🎀", label: "러블리 큐트 — 리본, 하트, 애교 폭발", en: "lovely, cute concept: ribbons, frills and heart details, pastel pink and cream palette, sweet glossy makeup" },
    { id: "kitsch", emoji: "💿", label: "키치 Y2K — 반짝이, 스티커, 힙한 장난기", en: "kitsch Y2K concept: playful mismatched colorful outfits, chrome and glitter accessories, sticker-like props, bold candy colors" },
    { id: "dark", emoji: "🖤", label: "다크 카리스마 — 블랙, 레더, 강렬한 눈빛", en: "dark charismatic concept: black leather and harness details, silver chains, smoky makeup, dramatic red and black lighting" },
    { id: "crush", emoji: "🔥", label: "걸크러시·힙합 — 스트릿, 자신감 만렙", en: "confident hip-hop street concept: oversized streetwear and cargo pieces, layered chains, bold neon graffiti stage" },
    { id: "dreamy", emoji: "🌙", label: "몽환 판타지 — 요정, 별빛, 신비로움", en: "dreamy fantasy concept: ethereal sheer and pearl-embellished outfits, soft lavender and silver palette, starlight and mist on stage" },
  ],
};

const GROUP_POSITIONS: Option[] = [
  { id: "leader", emoji: "👑", label: "리더 — 멤버들을 이끄는 든든한 기둥", en: "the leader" },
  { id: "vocal", emoji: "🎶", label: "메인보컬 — 고음 파트는 내 거", en: "the main vocalist" },
  { id: "dancer", emoji: "💃", label: "메인댄서 — 센터에서 독무 담당", en: "the main dancer" },
  { id: "rapper", emoji: "🎧", label: "메인래퍼 — 킬링 파트 랩 담당", en: "the main rapper" },
  { id: "visual", emoji: "✨", label: "비주얼·센터 — 얼굴이 곧 장르", en: "the visual and center" },
  { id: "maknae", emoji: "🍼", label: "막내 — 형/언니들의 귀염둥이", en: "the youngest member (maknae)" },
];

const SOLO_POSITIONS: Option[] = [
  { id: "vocal", emoji: "🎶", label: "보컬 — 라이브로 귀 호강시키는 음색 장인", en: "a powerhouse vocalist" },
  { id: "dancer", emoji: "💃", label: "퍼포먼스 — 춤선 하나로 무대 장악", en: "a performance-focused dancer" },
  { id: "rapper", emoji: "🎧", label: "랩·프로듀싱 — 작사·작곡까지 직접", en: "a rapper and self-producer" },
  { id: "allround", emoji: "🌟", label: "올라운더 — 노래·춤·비주얼 다 됨", en: "an all-rounder (vocals, dance and visuals)" },
];

export function positionQuestion(debut: string | undefined): Question {
  return debut === "solo"
    ? { id: "position", title: "솔로 가수 나의 최강 무기는?", options: SOLO_POSITIONS }
    : { id: "position", title: "첫 단체 연습 날,\n자연스럽게 맡게 된 내 포지션은?", options: GROUP_POSITIONS };
}

export const PERSONALITY: Question = {
  id: "personality",
  title: "음악방송 대기실,\n카메라가 꺼진 뒤 나는?",
  options: [
    { id: "bright", emoji: "☀️", label: "쉬지 않고 떠드는 대기실 분위기 메이커", en: "bright, energetic mood-maker who never stops talking" },
    { id: "shy", emoji: "🫣", label: "구석에서 조용히… 근데 무대만 서면 돌변", en: "shy and quiet off stage, but transforms completely on stage" },
    { id: "chic", emoji: "😎", label: "말수 적은 시크함, 알고 보면 츤데레", en: "chic and reserved, secretly a warm-hearted tsundere" },
    { id: "quirky", emoji: "🛸", label: "혼자 이상한 춤 추는 4차원 엉뚱함", en: "quirky, unpredictable four-dimensional free spirit" },
    { id: "caring", emoji: "🧸", label: "멤버들 간식 챙기는 다정한 엄마·아빠 담당", en: "warm, caring person who looks after everyone" },
  ],
};

export const STAGE: Question = {
  id: "stage",
  title: "꿈에 그리던 데뷔 무대,\n어디서 첫 인사를 할까?",
  options: [
    { id: "musicshow", emoji: "📺", label: "음악방송 컴백 무대 — 엔딩 요정 클로즈업까지", en: "a weekly TV music show stage with LED screens, colorful spotlights and confetti" },
    { id: "awards", emoji: "🏆", label: "연말 시상식 — 화려한 특별 무대", en: "a grand year-end awards show stage with pyrotechnics, golden lights and huge production" },
    { id: "stadium", emoji: "🏟️", label: "월드투어 스타디움 — 끝없는 응원봉 물결", en: "a world-tour stadium concert stage, an endless sea of glowing lightsticks behind, massive spotlights" },
    { id: "mv", emoji: "🎬", label: "뮤직비디오 세트 — 영화 같은 한 장면", en: "a cinematic music video set with dramatic art-directed lighting and props" },
  ],
};

/** 화면에 보여 줄 질문 순서 (포지션 질문은 데뷔 형태에 따라 달라져요) */
export function questionsFor(answers: Partial<Answers>): Question[] {
  return [DEBUT, CONCEPT, positionQuestion(answers.debut), PERSONALITY, STAGE];
}

export const QUESTION_COUNT = 5;

/** 답변을 검증하고 선택지 객체로 바꿔요. 잘못되면 null */
export function resolveAnswers(raw: unknown): Record<QuestionId, Option> | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Partial<Answers>;
  const out: Partial<Record<QuestionId, Option>> = {};
  for (const q of questionsFor(a)) {
    const opt = q.options.find((o) => o.id === a[q.id]);
    if (!opt) return null;
    out[q.id] = opt;
  }
  return out as Record<QuestionId, Option>;
}
