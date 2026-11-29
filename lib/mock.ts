import type { IdolProfile } from "./profile";

/** MOCK_DEBUT=1 일 때 API 호출 없이 화면을 확인하기 위한 샘플 결과 (로컬 전용) */
export function mockProfile(name: string, solo: boolean): IdolProfile {
  void name;
  return {
    subject: "person",
    actName: solo ? "루미" : "스텔라루프",
    actNameEn: solo ? "LUMI" : "STELLALOOP",
    stageName: solo ? "루미" : "하랑",
    headlines: ["데뷔 3주 만에 음원차트 1위 직행", "엔딩 요정 직캠 하루 만에 500만 뷰", "팬사인회 3시간 연장한 미담 화제"],
    greeting: solo ? "안녕하세요, 루미입니다!" : "둘! 셋! 반짝이는 고리, 스텔라루프!",
    agency: "문라이트엔터",
    concept: { title: "여름밤 하이틴", keywords: ["청량", "교복", "수영장"] },
    position: { title: solo ? "올라운더" : "리더 · 메인댄서", killingPart: "후렴 직전 8마디 독무" },
    moe: { emoji: "🐰", name: "말랑 토깽이", look: "" },
    personality: ["분위기메이커", "갭모에", "다정함"],
    charmPoints: [
      { emoji: "😆", text: "엔딩 요정 때 터진 웃음" },
      { emoji: "💌", text: "팬 이름 한 번에 기억" },
      { emoji: "🕺", text: "연습 영상 속 박자 장인" },
    ],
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
    fandom: { name: solo ? "루미너스" : "루퍼", colorName: "아쿠아 민트", colorHex: "#5ED6C8", lightstick: "반짝이는 고리 모양" },
    fanComments: [
      { nickname: "하랑이밥줘", text: "눈 마주친 줄 알았는데 진짜였대… 오늘부터 1일 ㅠㅠ" },
      { nickname: "루프탈출불가", text: "직캠 무한반복 중 ㅋㅋㅋ 출근 못 함" },
      { nickname: "민트초코단", text: "엔딩 요정 표정 미쳤다 진짜 💫" },
      { nickname: "새벽세시덕", text: "이 노래 무한 스밍 각이다 🎧" },
      { nickname: "포카수집가", text: "포카 교환하실 분 구해요ㅠㅠ 하랑 최애" },
      { nickname: "응원봉흔들어", text: "다음 콘서트 무조건 간다 🔥" },
    ],
    visual: { outfit: "", hairMakeup: "", pose: "", lightstick: "" },
  };
}
