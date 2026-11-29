import { connection } from "next/server";
import { getQuestions } from "@/lib/store";

/** 테스트 화면이 쓰는 질문 목록 (관리자 편집본이 있으면 그것). 요청마다 새로 읽어요. */
export async function GET() {
  await connection();
  const questions = await getQuestions();
  return Response.json({ questions }, { headers: { "Cache-Control": "no-store" } });
}
