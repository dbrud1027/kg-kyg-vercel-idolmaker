import type { IdolProfile } from "./profile";

/** MOCK_DEBUT=1 일 때 API 호출 없이 화면을 확인하기 위한 샘플 결과 (로컬 전용) */
export function mockProfile(name: string, solo: boolean): IdolProfile {
  void name;
  return {
    subject: "person",
    actName: solo ? "루미" : "스텔라루프",
    actNameEn: solo ? "LUMI" : "STELLALOOP",
    stageName: solo ? "루미" : "하랑",
    tagline: "음원차트 올킬한 괴물 신인",
    greeting: solo ? "안녕하세요, 루미입니다!" : "둘! 셋! 반짝이는 고리, 스텔라루프!",
    agency: "문라이트엔터",
    concept: { title: "여름밤 하이틴", keywords: ["청량", "교복", "수영장"] },
    position: { title: solo ? "올라운더" : "리더 · 메인댄서", killingPart: "후렴 직전 8마디 독무" },
    moe: { emoji: "🐰", name: "말랑 토깽이" },
    personality: ["분위기메이커", "갭모에", "다정함"],
    charmPoints: ["엔딩 요정 때 터진 웃음", "팬 이름 한 번에 기억", "연습 영상 속 박자 장인"],
    songs: [
      { title: "Summer Loop", kind: "타이틀곡", desc: "청량 신스팝, 손가락 고리 '루프 댄스'가 포인트" },
      { title: "별빛 수영장", kind: "수록곡", desc: "밤 수영장의 설렘을 담은 R&B 발라드" },
      { title: "Pop! Pop!", kind: "선공개곡", desc: "탄산처럼 톡 쏘는 키치 댄스곡, 챌린지 1억 뷰" },
    ],
    ranking: {
      chartName: "스타멜로",
      weekly: [78, 52, 31, 18, 9, 4, 2, 1],
      stats: [
        { label: "음방 1위", value: "3관왕" },
        { label: "MV 조회수", value: "2,800만" },
        { label: "신인상", value: "4개" },
      ],
    },
    rival: { name: solo ? "세라핀" : "블루아워", line: "같은 날 데뷔한 동기, 챌린지 품앗이 중" },
    fandom: { name: solo ? "루미너스" : "루퍼", colorName: "아쿠아 민트", colorHex: "#5ED6C8", lightstick: "반짝이는 고리 모양" },
    fanComment: "눈 마주친 줄 알았는데 진짜였대… 오늘부터 1일",
    visual: { outfit: "", hairMakeup: "", pose: "", lightstick: "" },
  };
}
