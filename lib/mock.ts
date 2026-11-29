import type { IdolProfile } from "./profile";

/** MOCK_DEBUT=1 일 때 API 호출 없이 화면을 확인하기 위한 샘플 결과 (로컬 전용) */
export function mockProfile(name: string, solo: boolean): IdolProfile {
  return {
    subject: "person",
    actName: solo ? "루미" : "스텔라루프",
    actNameEn: solo ? "LUMI" : "STELLALOOP",
    stageName: solo ? "루미" : "하랑",
    tagline: "데뷔 3개월 만에 음원차트 올킬한 괴물 신인",
    greeting: solo ? "안녕하세요, 루미입니다!" : "둘! 셋! 우리는 반짝이는 고리, 스텔라루프입니다!",
    agency: "문라이트엔터테인먼트",
    concept: {
      title: "여름밤 하이틴",
      desc: `${name}의 청량한 에너지를 담은 여름밤 하이틴 컨셉. 반짝이는 수영장 세트와 교복 스타일링으로 데뷔하자마자 '여름 그 자체'라는 별명을 얻었다.`,
    },
    position: {
      title: solo ? "올라운더" : "리더 · 메인댄서",
      desc: "후렴 직전 8마디 독무가 킬링파트. 무대 끝날 때마다 멤버들 머리를 쓰다듬어 주는 장면이 매번 화제가 된다.",
    },
    moe: { emoji: "🐰", name: "말랑 토깽이", desc: "무대 위에선 날렵하지만 대기실에선 볼 빵빵하게 간식 먹는 토끼." },
    personality: {
      keywords: ["분위기메이커", "갭모에", "다정함"],
      desc: "카메라 앞에선 시크한 표정, 꺼지면 멤버들과 깔깔대는 반전 매력의 소유자.",
    },
    charmPoints: [
      "엔딩 요정 때 숨 고르다 갑자기 터진 웃음",
      "팬사인회에서 팬 이름을 한 번에 기억해 불러 주는 다정함",
      "안무 연습 영상에서 혼자 박자 쪼개는 디테일",
    ],
    songs: [
      { title: "Summer Loop", kind: "타이틀곡", desc: "청량한 신스팝에 손가락으로 고리를 만드는 '루프 댄스'가 포인트." },
      { title: "별빛 수영장", kind: "수록곡", desc: "밤 수영장의 설렘을 담은 R&B 발라드." },
      { title: "Pop! Pop!", kind: "선공개곡", desc: "탄산처럼 톡 쏘는 키치 댄스곡, 챌린지 조회수 1억 돌파." },
    ],
    ranking: {
      headline: "가상 음원차트 '스타멜로' 주간 1위",
      details: ["음악방송 3관왕 (데뷔 4주 차)", "신인상 투표 1위", "데뷔 MV 24시간 조회수 2,800만"],
    },
    rival: { name: solo ? "세라핀" : "블루아워", desc: "같은 날 데뷔한 동기. 서로의 챌린지를 따라 해 주는 훈훈한 라이벌." },
    fandom: { name: solo ? "루미너스" : "루퍼", colorName: "아쿠아 민트", colorHex: "#5ED6C8", lightstick: "반짝이는 고리 모양 응원봉" },
    fanComment: "무대에서 눈 마주친 줄 알았는데 진짜 마주쳤대… 오늘부터 1일",
    visual: { outfit: "", hairMakeup: "", pose: "" },
  };
}
