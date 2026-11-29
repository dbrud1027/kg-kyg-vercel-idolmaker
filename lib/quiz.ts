/**
 * 아이돌 메이커 질문지.
 * - 기본 질문 5개(DEFAULT_QUESTIONS)는 코드에 있고, 관리자가 편집하면 저장소(Upstash Redis)의 버전을 써요.
 * - 질문의 role 이 핵심 설정(debut/concept/position/personality/stage)이면 답변의 value 가 결과의 뼈대를 정해요.
 * - role 이 "extra"(관리자가 추가한 질문)면 답변의 meaning 을 프로필 작성 AI 가 참고만 해요.
 */

export type CoreRole = "debut" | "concept" | "position" | "personality" | "stage";
export type Role = CoreRole | "extra";
export const CORE_ROLES: CoreRole[] = ["debut", "concept", "position", "personality", "stage"];

export const ROLE_LABEL: Record<Role, string> = {
  debut: "데뷔 형태",
  concept: "컨셉",
  position: "포지션",
  personality: "성격",
  stage: "데뷔 무대",
  extra: "추가 질문 (프로필 참고)",
};

/** 핵심 설정 값마다 고정된 이미지 프롬프트 설명 */
type CoreValue = { label: string; meaning: string; en: string; enSolo?: string };

export const CORE_VALUES: Record<CoreRole, Record<string, CoreValue>> = {
  debut: {
    group: { label: "그룹", meaning: "그룹 아이돌", en: "a member of a K-pop idol group" },
    solo: { label: "솔로", meaning: "솔로 아티스트", en: "a K-pop solo artist" },
  },
  concept: {
    teen: {
      label: "청량 하이틴",
      meaning: "청량 하이틴 컨셉",
      en: "fresh, sparkling summer high-teen concept: preppy school-inspired stage outfits, mint/sky-blue and white palette, bright sunny stage",
    },
    cute: {
      label: "러블리 큐트",
      meaning: "러블리 큐트 컨셉",
      en: "lovely, cute concept: ribbons, frills and heart details, pastel pink and cream palette, sweet glossy makeup",
    },
    kitsch: {
      label: "키치 Y2K",
      meaning: "키치 Y2K 컨셉",
      en: "kitsch Y2K concept: playful mismatched colorful outfits, chrome and glitter accessories, bold candy colors",
    },
    dark: {
      label: "다크 카리스마",
      meaning: "다크 카리스마 컨셉",
      en: "dark charismatic concept: black leather and harness details, silver chains, smoky makeup, dramatic red and black lighting",
    },
    crush: {
      label: "걸크러시·힙합",
      meaning: "걸크러시·힙합 컨셉",
      en: "confident hip-hop street concept: oversized streetwear and cargo pieces, layered chains, bold neon graffiti stage",
    },
    dreamy: {
      label: "몽환 판타지",
      meaning: "몽환 판타지 컨셉",
      en: "dreamy fantasy concept: ethereal sheer and pearl-embellished outfits, soft lavender and silver palette, starlight and mist on stage",
    },
  },
  position: {
    leader: { label: "리더", meaning: "리더 (솔로라면 무대를 직접 이끄는 올라운더)", en: "the leader", enSolo: "an all-rounder who leads every part of their own stage" },
    vocal: { label: "메인보컬", meaning: "메인보컬", en: "the main vocalist", enSolo: "a powerhouse vocalist" },
    dancer: { label: "메인댄서", meaning: "메인댄서", en: "the main dancer", enSolo: "a performance-focused dancer" },
    rapper: { label: "메인래퍼", meaning: "메인래퍼", en: "the main rapper", enSolo: "a rapper and self-producer" },
    visual: { label: "비주얼·센터", meaning: "비주얼·센터", en: "the visual and center", enSolo: "a visual-centric artist" },
    maknae: { label: "막내", meaning: "막내 (솔로라면 사랑스러운 매력 담당)", en: "the youngest member (maknae)", enSolo: "a charming, playful artist" },
  },
  personality: {
    bright: { label: "분위기 메이커", meaning: "쉬지 않고 떠드는 분위기 메이커", en: "bright, energetic mood-maker" },
    shy: { label: "무대 위 돌변", meaning: "평소엔 수줍지만 무대에선 돌변하는 타입", en: "shy off stage, but transforms completely on stage" },
    chic: { label: "시크 츤데레", meaning: "시크하지만 알고 보면 츤데레", en: "chic and reserved, secretly warm-hearted" },
    quirky: { label: "4차원", meaning: "엉뚱한 4차원", en: "quirky, unpredictable free spirit" },
    caring: { label: "다정다감", meaning: "다정하게 모두를 챙기는 타입", en: "warm, caring person who looks after everyone" },
  },
  stage: {
    stadium: { label: "월드투어 스타디움", meaning: "월드투어 스타디움 콘서트가 데뷔 무대", en: "a world-tour stadium concert stage, an endless sea of glowing lightsticks behind, massive spotlights" },
    awards: { label: "연말 시상식", meaning: "연말 시상식 특별 무대가 데뷔 무대", en: "a grand year-end awards show stage with pyrotechnics, golden lights and huge production" },
    mv: { label: "뮤직비디오 세트", meaning: "뮤직비디오 세트가 데뷔 무대", en: "a cinematic music video set with dramatic art-directed lighting and props" },
    musicshow: { label: "음악방송", meaning: "음악방송 무대가 데뷔 무대", en: "a weekly TV music show stage with LED screens, colorful spotlights and confetti" },
  },
};

export type QuizOption = {
  label: string;
  /** 핵심 질문일 때 연결되는 설정 값 (CORE_VALUES 의 키) */
  value?: string;
  /** AI 에게 넘기는 의미 (비우면 설정 값의 기본 의미) */
  meaning: string;
};

export type Question = {
  id: string;
  role: Role;
  title: string;
  /** 문항 아래 캐릭터 그림 (비우면 없음) */
  image: string;
  options: QuizOption[];
};

export const MAX_OPTIONS = 4;
export const QUESTION_IMAGES = ["/q/q1.png", "/q/q2.png", "/q/q3.png", "/q/q4.png", "/q/q5.png", "/q/q6.png"];

export const DEFAULT_QUESTIONS: Question[] = [
  {
    id: "debut",
    role: "debut",
    title: "어려운 과제가 주어졌다.\n나는 어떻게 해결할까?",
    image: "/q/q1.png",
    options: [
      { label: "다 같이 머리 맞대고 헤쳐 나가는 게 좋아", value: "group", meaning: "그룹 아이돌 (함께할 때 빛나는 타입)" },
      { label: "역할을 나눠서 각자 잘하는 걸 맡을래", value: "group", meaning: "그룹 아이돌 (팀워크형)" },
      { label: "혼자 집중해야 속도도 결과도 좋아", value: "solo", meaning: "솔로 아티스트 (혼자 무대를 채우는 타입)" },
      { label: "일단 내 방식대로 끝까지 밀어붙여 본다", value: "solo", meaning: "솔로 아티스트 (자기 색이 뚜렷한 타입)" },
    ],
  },
  {
    id: "concept",
    role: "concept",
    title: "갑자기 생긴 3일의 휴가!\n가장 끌리는 여행지는?",
    image: "/q/q2.png",
    options: [
      { label: "파도 소리 들리는 여름 바닷가", value: "teen", meaning: "청량 하이틴 컨셉" },
      { label: "예쁜 디저트 카페 투어", value: "cute", meaning: "러블리 큐트 컨셉" },
      { label: "빈티지 소품샵과 오락실 골목", value: "kitsch", meaning: "키치 Y2K 컨셉" },
      { label: "비 오는 밤, 네온 가득한 도시", value: "dark", meaning: "다크 카리스마 컨셉" },
    ],
  },
  {
    id: "position",
    role: "position",
    title: "친구들이랑 노래방에 갔다.\n나는 주로?",
    image: "/q/q3.png",
    options: [
      { label: "방 잡고 다들 한 곡씩 부르게 챙긴다", value: "leader", meaning: "리더 (솔로라면 무대를 직접 이끄는 올라운더)" },
      { label: "고음 나오는 곡은 무조건 내 차례", value: "vocal", meaning: "메인보컬" },
      { label: "노래보다 안무 따라 하는 게 더 신난다", value: "dancer", meaning: "메인댄서" },
      { label: "탬버린 흔들며 분위기 띄우는 귀염둥이", value: "maknae", meaning: "막내 (솔로라면 사랑스러운 매력 담당)" },
    ],
  },
  {
    id: "personality",
    role: "personality",
    title: "단톡방에 메시지가 300개 쌓였다.\n나는?",
    image: "/q/q4.png",
    options: [
      { label: "이미 그중 100개는 내가 보낸 거다", value: "bright", meaning: "쉬지 않고 떠드는 분위기 메이커" },
      { label: "조용히 다 읽고… 이모티콘 하나 보낸다", value: "shy", meaning: "평소엔 수줍지만 무대에선 돌변하는 타입" },
      { label: "필요한 말만 짧게. 'ㅇㅋ'", value: "chic", meaning: "시크하지만 알고 보면 츤데레" },
      { label: "흐름 끊고 갑자기 웃긴 짤 투척", value: "quirky", meaning: "엉뚱한 4차원" },
    ],
  },
  {
    id: "stage",
    role: "stage",
    title: "생각만 해도\n가장 가슴 뛰는 순간은?",
    image: "/q/q5.png",
    options: [
      { label: "수만 명이 내 이름을 한목소리로 부를 때", value: "stadium", meaning: "월드투어 스타디움 콘서트가 데뷔 무대" },
      { label: "모두의 박수 속에서 트로피를 들어 올릴 때", value: "awards", meaning: "연말 시상식 특별 무대가 데뷔 무대" },
      { label: "영화 같은 장면 속 주인공이 됐을 때", value: "mv", meaning: "뮤직비디오 세트가 데뷔 무대" },
      { label: "매주 보던 TV 프로그램에 내가 나올 때", value: "musicshow", meaning: "음악방송 무대가 데뷔 무대" },
    ],
  },
];

/** 결과 생성에 쓰는 해석된 답변 */
export type ResolvedChoice = { id: string; label: string; meaning: string; en: string; enSolo?: string };
export type ResolvedAnswers = Record<CoreRole, ResolvedChoice> & {
  extras: { question: string; answer: string; meaning: string }[];
};

/** 답변은 { 질문 id: 선택지 번호 } 로 주고받아요 */
export type AnswerIndexes = Record<string, number>;

/** 답변을 검증하고 해석해요. 잘못되면 null */
export function resolveAnswers(questions: Question[], raw: unknown): ResolvedAnswers | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Record<string, unknown>;
  const out: Partial<Record<CoreRole, ResolvedChoice>> = {};
  const extras: ResolvedAnswers["extras"] = [];
  for (const q of questions) {
    const idx = a[q.id];
    const opt = typeof idx === "number" ? q.options[idx] : undefined;
    if (!opt) return null;
    if (q.role === "extra") {
      extras.push({ question: q.title.replace(/\n/g, " "), answer: opt.label, meaning: opt.meaning || opt.label });
      continue;
    }
    const core = opt.value ? CORE_VALUES[q.role][opt.value] : undefined;
    if (!core) return null;
    out[q.role] = { id: opt.value!, label: opt.label, meaning: opt.meaning || core.meaning, en: core.en, enSolo: core.enSolo };
  }
  for (const r of CORE_ROLES) if (!out[r]) return null;
  return { ...(out as Record<CoreRole, ResolvedChoice>), extras };
}

/** 관리자가 저장한 질문 목록을 검증해요. 문제가 있으면 오류 메시지 */
export function validateQuestions(input: unknown): { ok: true; questions: Question[] } | { ok: false; error: string } {
  if (!Array.isArray(input) || input.length === 0) return { ok: false, error: "질문이 하나도 없어요." };
  if (input.length > 12) return { ok: false, error: "질문은 최대 12개까지 만들 수 있어요." };
  const questions: Question[] = [];
  const ids = new Set<string>();
  const roles = new Set<CoreRole>();
  for (const [i, raw] of input.entries()) {
    const q = raw as Partial<Question>;
    const n = i + 1;
    const role = q.role as Role;
    if (!role || !(role in ROLE_LABEL)) return { ok: false, error: `${n}번 질문의 종류가 올바르지 않아요.` };
    const title = String(q.title ?? "").trim().slice(0, 80);
    if (!title) return { ok: false, error: `${n}번 질문 내용을 입력해 주세요.` };
    let id = String(q.id ?? "").trim() || `q${Date.now()}${i}`;
    if (ids.has(id)) id = `${id}_${i}`;
    ids.add(id);
    if (role !== "extra") {
      if (roles.has(role)) return { ok: false, error: `'${ROLE_LABEL[role]}' 질문이 두 개예요. 핵심 질문은 하나씩만 있어야 해요.` };
      roles.add(role);
    }
    const opts = Array.isArray(q.options) ? q.options : [];
    if (opts.length < 2 || opts.length > MAX_OPTIONS) return { ok: false, error: `${n}번 질문의 답변은 2~${MAX_OPTIONS}개여야 해요.` };
    const options: QuizOption[] = [];
    for (const [j, o] of opts.entries()) {
      const label = String(o?.label ?? "").trim().slice(0, 60);
      if (!label) return { ok: false, error: `${n}번 질문의 ${j + 1}번 답변을 입력해 주세요.` };
      const meaning = String(o?.meaning ?? "").trim().slice(0, 100);
      if (role === "extra") {
        options.push({ label, meaning });
      } else {
        const value = String(o?.value ?? "");
        if (!CORE_VALUES[role][value]) return { ok: false, error: `${n}번 질문의 ${j + 1}번 답변에 연결할 '${ROLE_LABEL[role]}' 값을 골라 주세요.` };
        options.push({ label, value, meaning });
      }
    }
    const image = QUESTION_IMAGES.includes(String(q.image)) ? String(q.image) : "";
    questions.push({ id, role, title, image, options });
  }
  for (const r of CORE_ROLES) if (!roles.has(r)) return { ok: false, error: `'${ROLE_LABEL[r]}' 질문은 지울 수 없어요. 결과를 만드는 데 꼭 필요해요.` };
  return { ok: true, questions };
}
