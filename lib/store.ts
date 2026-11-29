import { Redis } from "@upstash/redis";
import { DEFAULT_QUESTIONS, type Question } from "./quiz";

/**
 * Upstash Redis 저장소. Vercel → Storage 에서 Upstash 를 연결하면
 * KV_REST_API_URL / KV_REST_API_TOKEN (또는 UPSTASH_REDIS_REST_URL / TOKEN) 이 자동으로 들어와요.
 * 연결 전에는 기본 질문으로 동작하고 통계는 저장하지 않아요.
 */
let redis: Redis | null | undefined;
function getRedis(): Redis | null {
  if (redis !== undefined) return redis;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  redis = url && token ? new Redis({ url, token }) : null;
  return redis;
}

export function hasStore() {
  return getRedis() !== null;
}

const QUESTIONS_KEY = "idolmaker:questions";
const RESULTS_KEY = "idolmaker:results";
const MAX_RESULTS = 2000;

export async function getQuestions(): Promise<Question[]> {
  const r = getRedis();
  if (!r) return DEFAULT_QUESTIONS;
  try {
    const saved = await r.get<Question[]>(QUESTIONS_KEY);
    return Array.isArray(saved) && saved.length ? saved : DEFAULT_QUESTIONS;
  } catch (err) {
    console.error("[store] getQuestions", err);
    return DEFAULT_QUESTIONS;
  }
}

export async function saveQuestions(questions: Question[]) {
  const r = getRedis();
  if (!r) throw new Error("저장소(Upstash Redis)가 연결되지 않았어요.");
  await r.set(QUESTIONS_KEY, questions);
}

export async function resetQuestions() {
  const r = getRedis();
  if (!r) throw new Error("저장소(Upstash Redis)가 연결되지 않았어요.");
  await r.del(QUESTIONS_KEY);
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
  const r = getRedis();
  if (!r) return;
  try {
    await r.lpush(RESULTS_KEY, JSON.stringify(rec));
    await r.ltrim(RESULTS_KEY, 0, MAX_RESULTS - 1);
  } catch (err) {
    console.error("[store] recordResult", err);
  }
}

export async function getResults(): Promise<ResultRecord[]> {
  const r = getRedis();
  if (!r) return [];
  const rows = await r.lrange<string | ResultRecord>(RESULTS_KEY, 0, MAX_RESULTS - 1);
  return rows
    .map((row) => {
      try {
        return typeof row === "string" ? (JSON.parse(row) as ResultRecord) : row;
      } catch {
        return null;
      }
    })
    .filter((x): x is ResultRecord => !!x);
}

export async function clearResults() {
  const r = getRedis();
  if (!r) throw new Error("저장소(Upstash Redis)가 연결되지 않았어요.");
  await r.del(RESULTS_KEY);
}
