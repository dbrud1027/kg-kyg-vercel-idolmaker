import { getApps, initializeApp, type App } from "firebase-admin/app";
import { FieldValue, getFirestore, type Firestore } from "firebase-admin/firestore";
import { DEFAULT_QUESTIONS, type Question } from "./quiz";

/**
 * Firestore 저장소.
 * - Firebase App Hosting: 서버의 기본 서비스 계정으로 자동 인증돼요 (키 필요 없음).
 * - 로컬 개발: .env.local 의 GOOGLE_APPLICATION_CREDENTIALS 가 서비스 계정 키 파일을 가리키면 돼요.
 * 브라우저는 Firestore 에 직접 접근하지 않고(firestore.rules 로 차단), 모든 읽기·쓰기는 이 서버 코드를 거쳐요.
 *
 * 컬렉션
 *   config/questions            관리자가 편집한 질문
 *   config/admins               관리자 이메일 목록 { emails: string[] }
 *   results/{id}                데뷔 결과 통계 (회원·비회원 모두, 이미지 없음)
 *   users/{uid}                 Google 로그인 회원 정보
 *   users/{uid}/cards/{cardId}  나만의 포토카드 보관함 (요약 + 썸네일)
 *   users/{uid}/cards/{cardId}/assets/main  원본 이미지(무대 사진·응원봉·모에화)
 */
let app: App | null | undefined;

export function getAdminApp(): App | null {
  if (app !== undefined) return app;
  const hasAdc = !!(process.env.FIREBASE_CONFIG || process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.K_SERVICE);
  if (!hasAdc) return (app = null);
  try {
    app = getApps().length ? getApps()[0] : initializeApp();
  } catch (err) {
    console.error("[store] Firebase Admin 초기화 실패", err);
    app = null;
  }
  return app;
}

let db: Firestore | null | undefined;
export function getDb(): Firestore | null {
  if (db !== undefined) return db;
  const a = getAdminApp();
  db = a ? getFirestore(a) : null;
  return db;
}

export function hasStore() {
  return getDb() !== null;
}

function need(): Firestore {
  const d = getDb();
  if (!d) throw new Error("저장소(Firestore)가 연결되지 않았어요.");
  return d;
}

/* ───────────── 질문 ───────────── */

const QUESTIONS_DOC = "config/questions";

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
  await need().doc(QUESTIONS_DOC).set({ questions, updatedAt: Date.now() });
}

export async function resetQuestions() {
  await need().doc(QUESTIONS_DOC).delete();
}

/* ───────────── 관리자 목록 ───────────── */

const ADMINS_DOC = "config/admins";

export async function getAdminEmails(): Promise<string[]> {
  const d = getDb();
  if (!d) return [];
  const snap = await d.doc(ADMINS_DOC).get();
  const emails = snap.data()?.emails;
  return Array.isArray(emails) ? emails.map((e: string) => e.toLowerCase()) : [];
}

export async function setAdminEmails(emails: string[]) {
  const clean = [...new Set(emails.map((e) => e.trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))];
  await need().doc(ADMINS_DOC).set({ emails: clean, updatedAt: Date.now() });
  return clean;
}

/* ───────────── 결과 통계 ───────────── */

const RESULTS = "results";
const MAX_RESULTS = 2000;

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
  /** 회원이면 uid, 비회원이면 null */
  uid?: string | null;
  loginType?: "google" | "guest";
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
  const d = need();
  for (;;) {
    const snap = await d.collection(RESULTS).limit(400).get();
    if (snap.empty) break;
    const batch = d.batch();
    snap.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }
}

/* ───────────── 회원 ───────────── */

export type UserRecord = {
  uid: string;
  email: string;
  name: string;
  photoURL: string;
  createdAt: number;
  lastLoginAt: number;
  cardCount: number;
};

export async function upsertUser(u: { uid: string; email: string; name: string; photoURL: string }) {
  const ref = need().collection("users").doc(u.uid);
  const snap = await ref.get();
  const now = Date.now();
  if (snap.exists) await ref.update({ email: u.email, name: u.name, photoURL: u.photoURL, lastLoginAt: now });
  else await ref.set({ ...u, createdAt: now, lastLoginAt: now, cardCount: 0 });
  return { ...(snap.data() as Partial<UserRecord>), ...u, lastLoginAt: now, cardCount: (snap.data()?.cardCount as number) ?? 0 };
}

export async function listUsers(): Promise<UserRecord[]> {
  const snap = await need().collection("users").orderBy("lastLoginAt", "desc").limit(500).get();
  return snap.docs.map((d) => d.data() as UserRecord);
}

/* ───────────── 포토카드 보관함 ───────────── */

export const MAX_CARDS = 10;

export type CardSummary = {
  id: string;
  createdAt: number;
  name: string;
  concept: string;
  solo: boolean;
  actName: string;
  actNameEn: string;
  stageName: string;
  positionTitle: string;
  colorHex: string;
  thumb: string;
};

export type CardInput = {
  name: string;
  concept: string;
  solo: boolean;
  profile: Record<string, unknown>;
  thumb: string;
  image: string;
  lightstick: string | null;
  moe: string | null;
};

function cardsOf(uid: string) {
  return need().collection("users").doc(uid).collection("cards");
}

export async function listCards(uid: string): Promise<CardSummary[]> {
  const snap = await cardsOf(uid).orderBy("createdAt", "desc").limit(MAX_CARDS).get();
  return snap.docs.map((d) => {
    const c = d.data();
    const p = (c.profile ?? {}) as Record<string, unknown> & { position?: { title?: string }; fandom?: { colorHex?: string } };
    return {
      id: d.id,
      createdAt: c.createdAt,
      name: c.name,
      concept: c.concept,
      solo: !!c.solo,
      actName: String(p.actName ?? ""),
      actNameEn: String(p.actNameEn ?? ""),
      stageName: String(p.stageName ?? ""),
      positionTitle: String(p.position?.title ?? ""),
      colorHex: String(p.fandom?.colorHex ?? "#9b6cff"),
      thumb: c.thumb,
    };
  });
}

/** 보관함에 저장. 10장이 넘으면 오류 */
export async function addCard(uid: string, input: CardInput): Promise<{ id: string; count: number }> {
  const d = need();
  const userRef = d.collection("users").doc(uid);
  const cardRef = cardsOf(uid).doc();
  return d.runTransaction(async (tx) => {
    // 오래된 순으로 읽어서, 10장이 넘치는 만큼 가장 오래된 카드부터 지워요
    const existing = (await tx.get(cardsOf(uid).orderBy("createdAt", "asc").select("createdAt"))).docs;
    const evict = existing.slice(0, Math.max(0, existing.length - (MAX_CARDS - 1)));
    for (const old of evict) {
      tx.delete(old.ref.collection("assets").doc("main"));
      tx.delete(old.ref);
    }
    const count = existing.length - evict.length + 1;
    const { image, lightstick, moe, ...summary } = input;
    tx.set(cardRef, { ...summary, createdAt: Date.now() });
    tx.set(cardRef.collection("assets").doc("main"), { image, lightstick, moe });
    tx.set(userRef, { cardCount: count }, { merge: true });
    return { id: cardRef.id, count };
  });
}

export async function getCard(uid: string, id: string) {
  const ref = cardsOf(uid).doc(id);
  const [card, assets] = await Promise.all([ref.get(), ref.collection("assets").doc("main").get()]);
  if (!card.exists) return null;
  return { id, ...card.data(), ...(assets.data() ?? {}) } as CardInput & { id: string; createdAt: number };
}

export async function deleteCard(uid: string, id: string) {
  const d = need();
  const ref = cardsOf(uid).doc(id);
  const batch = d.batch();
  batch.delete(ref.collection("assets").doc("main"));
  batch.delete(ref);
  batch.set(d.collection("users").doc(uid), { cardCount: FieldValue.increment(-1) }, { merge: true });
  const snap = await ref.get();
  if (!snap.exists) return false;
  await batch.commit();
  return true;
}
