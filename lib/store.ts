import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { DEFAULT_QUESTIONS, type Question } from "./quiz";

/**
 * Firestore 저장소 (질문 편집본, 데뷔 결과 통계).
 * - Firebase App Hosting: 서버의 기본 서비스 계정으로 자동 인증돼요 (키 필요 없음).
 * - 로컬 개발: .env.local 의 GOOGLE_APPLICATION_CREDENTIALS 가 서비스 계정 키 파일을 가리키면 돼요.
 * - 다른 곳(Vercel 등): FIREBASE_SERVICE_ACCOUNT 에 서비스 계정 JSON 을 넣으면 동작해요.
 * 아무 인증 정보도 없으면 기본 질문으로 동작하고 통계는 저장하지 않아요.
 */
let db: Firestore | null | undefined;

function getDb(): Firestore | null {
  if (db !== undefined) return db;
  const inline = process.env.FIREBASE_SERVICE_ACCOUNT;
  const hasAdc = !!(process.env.FIREBASE_CONFIG || process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.K_SERVICE);
  if (!inline && !hasAdc) return (db = null);
  try {
    let app: App;
    if (getApps().length) app = getApps()[0];
    else if (inline) app = initializeApp({ credential: cert(JSON.parse(inline)) });
    else app = initializeApp();
    db = getFirestore(app);
  } catch (err) {
    console.error("[store] Firestore 초기화 실패", err);
    db = null;
  }
  return db;
}

export function hasStore() {
  return getDb() !== null;
}

const QUESTIONS_DOC = "config/questions";
const RESULTS = "results";
const MAX_RESULTS = 2000;

export async function getQuestions(): Promise<Question[]> {
  const d = getDb();
  if (!d) return DEFAULT_QUESTIONS;
  try {
    const snap = await d.doc(QUESTIONS_DOC).get();
    const saved = snap.exists ? (snap.data()?.questions as Question[] | undefined) : undefined;
    return Array.isArray(saved) && saved.length ? saved : DEFAULT_QUESTIONS;
  } catch (err) {
    console.error("[store] getQuestions", err);
    return DEFAULT_QUESTIONS;
  }
}

export async function saveQuestions(questions: Question[]) {
  const d = getDb();
  if (!d) throw new Error("저장소(Firestore)가 연결되지 않았어요.");
  await d.doc(QUESTIONS_DOC).set({ questions, updatedAt: Date.now() });
}

export async function resetQuestions() {
  const d = getDb();
  if (!d) throw new Error("저장소(Firestore)가 연결되지 않았어요.");
  await d.doc(QUESTIONS_DOC).delete();
}

/** 통계용 결과 기록 (사진·생성 이미지는 저장하지 않아요) */
export type ResultRecord = {
  at: number;
  name: string;
  subject: string;
  debut: string;
  concept: string;
  position: string;
  personality: string;
  stage: string;
  actName: string;
  actNameEn: string;
  stageName: string;
  positionTitle: string;
  conceptTitle: string;
  fandomName: string;
  colorHex: string;
  extras: { question: string; answer: string }[];
};

export async function recordResult(rec: ResultRecord) {
  const d = getDb();
  if (!d) return;
  try {
    await d.collection(RESULTS).add(rec);
  } catch (err) {
    console.error("[store] recordResult", err);
  }
}

export async function getResults(): Promise<ResultRecord[]> {
  const d = getDb();
  if (!d) return [];
  const snap = await d.collection(RESULTS).orderBy("at", "desc").limit(MAX_RESULTS).get();
  return snap.docs.map((doc) => doc.data() as ResultRecord);
}

export async function clearResults() {
  const d = getDb();
  if (!d) throw new Error("저장소(Firestore)가 연결되지 않았어요.");
  // 500개씩 나눠서 지워요 (Firestore 일괄 처리 한도)
  for (;;) {
    const snap = await d.collection(RESULTS).limit(400).get();
    if (snap.empty) break;
    const batch = d.batch();
    snap.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }
}
