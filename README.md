# 🎤 아이돌 메이커

사진 한 장과 심리테스트 5문항, 이름을 입력하면 **나만의 K-pop 아이돌 데뷔 프로필**과 **얼굴은 그대로인 무대 사진**, **팬덤 응원봉 이미지**를 만들어 주는 웹 심리테스트형 마이크로 서비스입니다. (반려동물 사진도 데뷔 가능!)

## 흐름

```
인트로 → 사진 업로드 → Q1~Q5 → 이름 입력 → 로딩(1~2분) → 결과 + 공유
```

| 문항 (보편적인 심리테스트) | 숨은 설정 |
| --- | --- |
| 어려운 과제가 주어졌다 | 그룹 / 솔로 |
| 3일 휴가, 끌리는 여행지 | 컨셉 4종 (청량·큐트·키치·다크) |
| 노래방에서 나는 | 포지션 (리더·메인보컬·메인댄서·막내) |
| 단톡방 메시지 300개 | 성격 |
| 가장 가슴 뛰는 순간 | 데뷔 무대 |

## 디자인 에셋

- `public/title-logo.png`, `public/stage-bg.jpg`, `public/idol-silhouette.png`, `public/q/q1~6.png`: ChatGPT(GPT 이미지)로 생성한 타이틀 로고, 무대 배경, 아이돌 실루엣, 문항 캐릭터
- 앨범 음반 모양은 컨셉별 SVG (`app/_components/Discs.tsx`), 인기 순위는 SVG 꺾은선 그래프 (`RankChart.tsx`)

## 동작 방식 (`app/api/debut/route.ts`)

1. **프로필 생성** — `gpt-5.4-mini` (Responses API, JSON Schema)가 사진 분위기 + 답변 + 이름으로 그룹/활동명, 컨셉, 포지션, 모에화 캐릭터, 성격, 입덕 포인트 3개, 최근 발매곡 3곡, 인기 순위, 라이벌, 팬덤을 만듭니다. 사진에 사람/동물이 없으면 여기서 멈춰요.
2. **무대 사진 생성** — `gpt-image-2.5-sunburst` (Images Edit API)에 사용자 사진을 넣고, 얼굴(동물은 종·털색·무늬)은 그대로 두고 의상·헤어메이크업·조명·무대만 바꾸도록 지시합니다. 1024×1536 세로 사진.
   - 동시에 팬덤 공식 응원봉과 모에화 캐릭터(2D 콩눈 동물) 이미지를 투명 배경으로 생성합니다 (quality low). 실패해도 결과는 SVG 응원봉·이모지로 보여 줘요.
3. 실존 아이돌·그룹·소속사 이름은 쓰지 않고 전부 가상으로 지어내도록 했습니다. (이미지 프롬프트에도 실존 그룹명을 넣지 않고 "톱클래스 K-pop 무대" 스타일로만 묘사)

사진은 생성에만 쓰고 서버에 저장하지 않습니다. 브라우저에서 긴 변 1024px로 줄여 보냅니다.

## 공유하기

- **링크 공유 썸네일(OG 이미지)**: `app/opengraph-image.jpg`, `app/twitter-image.jpg` (1200×630). 배경은 GPT 이미지로 생성(`assets/og/og-background.png`)하고, 로고·문구를 가운데 630×630 안에 모아서 가로형·1:1 썸네일 모두에서 잘리지 않아요. 문구를 바꾸려면 `assets/og/og-template.html` 수정 후 `node scripts/make-og.mjs`.

- **결과 공유하기**: 결과를 9:16 카드 이미지(PNG)로 그려서 모바일 공유 시트로 공유 (지원 안 되면 문구 복사)
- **카드 저장 / 링크 복사 / X 공유**

## 수정하기 좋은 곳

| 바꾸고 싶은 것 | 파일 |
| --- | --- |
| 질문·선택지 문구, 프롬프트용 영어 설명 | `lib/quiz.ts` |
| 프로필 작성 규칙(말투, 항목), 이미지 프롬프트 | `lib/openai.ts` |
| 결과 항목(스키마) | `lib/profile.ts` |
| 화면 | `app/_components/IdolApp.tsx`, `ResultView.tsx` |
| 공유 카드 디자인 | `app/_components/shareCard.ts` |

## 환경 변수

| 이름 | 필수 | 설명 |
| --- | --- | --- |
| `OPENAI_API_KEY` | ✅ | OpenAI API 키 |
| `ADMIN_PASSWORD` | 관리자 페이지 사용 시 | 관리자 비밀번호 |
| `GOOGLE_APPLICATION_CREDENTIALS` | 로컬 개발 시 | Firestore 용 서비스 계정 키 파일 경로 (App Hosting 에서는 필요 없음) |
| `OPENAI_IMAGE_MODEL` / `OPENAI_IMAGE_QUALITY` / `OPENAI_TEXT_MODEL` | | 기본값 `gpt-image-2.5-sunburst` / `medium` / `gpt-5.4-mini` |
| `RATE_LIMIT_PER_HOUR` | | IP당 시간당 생성 횟수 (기본 5) |
| `MOCK_DEBUT` | | 로컬에서 `1`이면 API 호출 없이 샘플 결과 |

## 데이터베이스

Firestore 하나만 써요. 구조는 아래 "Firestore 구조"를 참고하세요.

## 로컬 실행

1. `.env.local` 에 `OPENAI_API_KEY`, `ADMIN_PASSWORD`, `GOOGLE_APPLICATION_CREDENTIALS` 를 넣어요 (`.env.example` 참고).
2. `npm install` → `npm run dev` → http://localhost:3000

## 배포 (Firebase App Hosting)

- 주소: https://kg-kyg-deploy.web.app (Firebase Hosting → App Hosting 서버로 연결, 원래 주소 https://idolmaker--kg-kyg-deploy.asia-east1.hosted.app 도 동작)
- 비밀값은 Cloud Secret Manager 에 저장: `firebase apphosting:secrets:set OPENAI_API_KEY` (`ADMIN_PASSWORD` 도 같은 방식)
- 배포: `firebase deploy --only apphosting,hosting,firestore:rules` (Hosting 도 같이 배포해야 web.app 캐시가 새로 고쳐져요)
- 설정 파일: `firebase.json`, `.firebaserc`, `apphosting.yaml`, `firestore.rules`, `hosting-public/`
- 서비스 계정 키는 `secret-key/` 폴더에 두고, git·업로드에서 모두 제외돼요.

## 기술 스택

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · OpenAI Responses API + Images API · Firebase App Hosting · Firestore

## 로그인과 권한 (Firebase Authentication · Google)

| 구분 | 누가 | 할 수 있는 것 |
| --- | --- | --- |
| 비회원 | 로그인 없이 "비회원으로 시작" | 테스트·결과 보기·공유 (나의 데뷔 리스트 저장 불가) |
| User (일반 회원) | Google 로그인한 모든 계정 | 위 기능 + 결과 자동 저장, **나만의 포토카드 보관함** |
| Admin (관리자) | Firestore `config/admins` 에 등록된 Google 계정 | 위 기능 + **관리자 페이지** (통계·질문 관리·회원 관리) |

- 테스트 시작(데뷔하러 가기)을 누르면 **Google 로그인 / 비회원으로 시작** 팝업이 떠요.
- 브라우저는 로그인 후 받은 ID 토큰을 `Authorization: Bearer` 로 보내고, 서버가 `firebase-admin` 으로 검증해요 (`lib/serverAuth.ts`).
- **첫 관리자 등록**: `/admin` 에서 Google 로그인 → "관리자 권한이 없어요" 화면에서 `ADMIN_PASSWORD` 입력 → 그 계정이 관리자로 등록돼요. 이후 관리자는 회원 관리 탭에서 다른 관리자를 추가·해제할 수 있어요.

## 나만의 포토카드 보관함 (`/archive`)

- Google 로그인 회원이 결과를 받으면 **자동으로 보관함에 저장**돼요. 결과 화면의 "결과 공유하기" 아래 **🗂 나의 데뷔 리스트 보기** 버튼으로 바로 갈 수 있어요.
- 최대 10장까지 쌓이고, 10장이 찬 상태에서 새로 저장하면 **가장 오래된 카드부터 자동으로 빠져요**.
- 비회원은 결과 화면의 "로그인하고 나의 데뷔 리스트에 담기" 버튼으로 로그인과 동시에 저장할 수 있어요.
- 보관함: 2열로 길게 나열된 포토카드 10칸(빈 칸은 점선 박스로 표시, 스크롤), 카드를 누르면 **결과창을 그대로 다시 조회**하고 **이미지로 다운로드**·삭제할 수 있어요.
- 이미지는 브라우저에서 줄여서 Firestore 문서(1MB 한도) 안에 저장해요: 목록용 썸네일은 카드 문서에, 원본(무대 사진·응원봉·모에화)은 `assets/main` 하위 문서에.

## 관리자 페이지 (`/admin`)

첫 화면 아래 **관리자** 링크 → Google 로그인(관리자 계정) → 통계 / 질문 관리 / 회원 관리.

- **통계**: 전체·오늘 데뷔 수, 그룹:솔로, 동물 데뷔, **회원:비회원**, 컨셉·포지션·성격·데뷔 무대 분포, 데뷔 기록 표(검색·CSV·전체 삭제).
- **질문 관리**: 질문·답변 문구 편집, 답변별 연결 설정, 캐릭터 그림, 순서 변경, 답변 추가/삭제(2~4개), 추가 질문(최대 12개), 기본 질문으로 되돌리기.
- **회원 관리**: 가입 회원 목록(권한·보관함 개수·가입일·최근 로그인), 회원 보관함 조회와 부적절한 카드 삭제, **관리자 계정 추가·해제**.

## Firestore 구조

| 경로 | 내용 |
| --- | --- |
| `config/questions` | 관리자가 편집한 질문 (없으면 코드의 기본 질문) |
| `config/admins` | 관리자 이메일 목록 |
| `results/{id}` | 데뷔 결과 통계 (회원 uid 또는 비회원, 이미지 없음) |
| `users/{uid}` | 회원 정보 (이메일·이름·사진·가입/최근 로그인·보관 개수) |
| `users/{uid}/cards/{cardId}` | 보관한 포토카드 요약 + 썸네일 |
| `users/{uid}/cards/{cardId}/assets/main` | 원본 이미지 |

브라우저는 Firestore 에 직접 접근하지 않아요 (`firestore.rules` 로 전부 차단). 모든 읽기·쓰기는 로그인 토큰을 검증하는 서버 API 를 거쳐요.
