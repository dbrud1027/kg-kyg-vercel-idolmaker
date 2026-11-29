/**
 * 아주 간단한 IP별 사용량 제한 (서버 메모리 기반, 최선 노력).
 * Vercel 서버 인스턴스가 여러 개 뜨면 인스턴스마다 따로 셉니다.
 * 확실한 비용 상한은 OpenAI 대시보드의 사용 한도(Usage limits)로 걸어 두세요.
 */
const WINDOW_MS = 60 * 60 * 1000;
const LIMIT = Number(process.env.RATE_LIMIT_PER_HOUR || 5);

const hits = new Map<string, number[]>();

export function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}
