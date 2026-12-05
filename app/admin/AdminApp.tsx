"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CORE_VALUES,
  MAX_OPTIONS,
  QUESTION_IMAGES,
  ROLE_LABEL,
  type CoreRole,
  type Question,
  type Role,
} from "@/lib/quiz";
import { clientAuth } from "@/lib/firebaseClient";
import type { ResultRecord } from "@/lib/store";
import { isCancelled, useAuth } from "../_components/AuthProvider";

type Tab = "stats" | "questions" | "members";
const TAB_LABEL: Record<Tab, string> = { stats: "통계", questions: "질문 관리", members: "회원 관리" };

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const user = clientAuth().currentUser;
  const send = async (forceRefresh: boolean) => {
    const token = user ? await user.getIdToken(forceRefresh) : "";
    return fetch(url, {
      cache: "no-store",
      ...init,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init?.headers },
    });
  };
  // 기기 시계가 틀려 만료된 토큰이 나간 경우: 새 토큰으로 한 번만 다시 시도
  let res = await send(false);
  if (res.status === 401 && user) res = await send(true);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "요청에 실패했어요."), { status: res.status });
  return data as T;
}

export default function AdminApp() {
  const { loading, user, isAdmin, signIn, signOut, refresh } = useAuth();
  const [tab, setTab] = useState<Tab>("stats");
  const [focusUid, setFocusUid] = useState<string | null>(null);
  const openMember = (uid: string) => {
    setFocusUid(uid);
    setTab("members");
  };
  const [store, setStore] = useState(true);
  const ready = !loading && !!user && isAdmin;

  useEffect(() => {
    if (!ready) return;
    api<{ store: boolean }>("/api/admin/questions")
      .then((d) => setStore(d.store))
      .catch(() => {});
  }, [ready]);

  const kicked = () => void refresh();

  return (
    <div className="min-h-screen w-full flex-1 bg-[#0a0d33] text-white">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0a0d33]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-5 py-3">
          <Link href="/" className="text-sm font-bold text-white/60 hover:text-white">
            ← 테스트로
          </Link>
          <h1 className="glow font-display text-xl">IDOL MAKER 관리자</h1>
          <div className="flex-1" />
          {ready && (
            <nav className="flex rounded-full bg-white/10 p-1 text-sm font-bold">
              {(Object.keys(TAB_LABEL) as Tab[]).map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setFocusUid(null);
                    setTab(t);
                  }}
                  className={`rounded-full px-4 py-1.5 ${tab === t ? "bg-gradient-to-r from-pink to-violet" : "text-white/70 hover:text-white"}`}
                >
                  {TAB_LABEL[t]}
                </button>
              ))}
            </nav>
          )}
          {user && (
            <div className="flex items-center gap-2 text-sm">
              <span className="hidden text-white/70 sm:inline">{user.email}</span>
              {ready && <span className="rounded-full bg-pink/30 px-2 py-0.5 text-[11px] font-black text-pink">ADMIN</span>}
              <button onClick={() => signOut()} className="font-bold text-white/60 hover:text-white">
                로그아웃
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8">
        {ready && !store && (
          <div className="mb-6 rounded-xl border border-butter/60 bg-butter/10 px-4 py-3 text-sm text-butter">
            저장소(Firestore)에 연결되지 않았어요. Firebase App Hosting 에서 실행하거나, 로컬에서는 .env.local 의 GOOGLE_APPLICATION_CREDENTIALS 를 확인해 주세요.
          </div>
        )}
        {loading && <p className="text-center text-white/60">불러오는 중…</p>}
        {!loading && !user && <AdminLogin onLogin={signIn} />}
        {!loading && user && !isAdmin && <NotAdmin email={user.email ?? ""} onClaimed={refresh} onSwitch={signOut} />}
        {ready && tab === "stats" && <Stats onUnauthorized={kicked} onOpenMember={openMember} />}
        {ready && tab === "questions" && <QuestionsEditor onUnauthorized={kicked} />}
        {ready && tab === "members" && <Members key={focusUid ?? "all"} myEmail={user.email ?? ""} focusUid={focusUid} onUnauthorized={kicked} />}
      </main>
    </div>
  );
}

/* ───────────────────────── 로그인 · 권한 ───────────────────────── */

function AdminLogin({ onLogin }: { onLogin: () => Promise<unknown> }) {
  const [err, setErr] = useState("");
  return (
    <div className="panel mx-auto mt-10 max-w-sm p-6 text-center">
      <p className="text-[11px] font-bold tracking-[0.3em] text-lilac">ADMIN</p>
      <h2 className="glow mt-1 font-display text-2xl">관리자 로그인</h2>
      <p className="mt-3 text-sm text-white/70">관리자로 등록된 Google 계정으로 로그인해 주세요.</p>
      <button
        onClick={() => onLogin().catch((e) => !isCancelled(e) && setErr("로그인하지 못했어요."))}
        className="mt-6 w-full rounded-full bg-white py-3 font-bold text-ink"
      >
        Google로 로그인
      </button>
      {err && <p className="mt-3 text-sm font-bold text-pink">{err}</p>}
    </div>
  );
}

/** 로그인은 했지만 관리자가 아닌 계정: 일반 사용자에게는 관리 기능을 보여주지 않아요 */
function NotAdmin({ email, onClaimed, onSwitch }: { email: string; onClaimed: () => Promise<void>; onSwitch: () => Promise<void> }) {
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function claim(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api("/api/admin/claim", { method: "POST", body: JSON.stringify({ password }) });
      await onClaimed();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "등록하지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel mx-auto mt-10 max-w-sm p-6">
      <p className="text-center text-3xl">🚫</p>
      <h2 className="glow mt-2 text-center font-display text-xl">관리자 권한이 없어요</h2>
      <p className="mt-2 text-center text-sm text-white/70">
        <b className="text-white">{email}</b> 은(는) 일반 회원 계정이에요.
        <br />
        테스트와 내 보관함만 이용할 수 있어요.
      </p>
      <div className="mt-5 flex justify-center gap-4 text-sm font-bold">
        <Link href="/archive" className="underline underline-offset-4">
          내 보관함
        </Link>
        <button onClick={() => onSwitch()} className="text-white/70 underline underline-offset-4">
          다른 계정으로 로그인
        </button>
      </div>
      <form onSubmit={claim} className="mt-6 border-t border-white/15 pt-5">
        <p className="text-xs font-bold text-white/60">처음 관리자를 등록하는 경우: 관리자 비밀번호를 입력하면 이 계정이 관리자가 돼요.</p>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          placeholder="관리자 비밀번호"
          className="mt-2 w-full rounded-lg border border-white/30 bg-white/10 px-3 py-2.5 text-sm outline-none focus:border-lilac"
        />
        {err && <p className="mt-2 text-sm font-bold text-pink">{err}</p>}
        <button disabled={!password || busy} className="cta mt-3 w-full rounded-full py-2.5 font-display">
          {busy ? "확인 중…" : "관리자로 등록"}
        </button>
      </form>
    </div>
  );
}

/* ───────────────────────── 통계 ───────────────────────── */

function labelOf(role: CoreRole, value: string) {
  return CORE_VALUES[role][value]?.label ?? value;
}

type StatRow = ResultRecord & { email?: string };

function Stats({ onUnauthorized, onOpenMember }: { onUnauthorized: () => void; onOpenMember: (uid: string) => void }) {
  const [rows, setRows] = useState<StatRow[] | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");

  const load = useCallback(() => {
    api<{ results: StatRow[] }>("/api/admin/stats")
      .then((d) => {
        setErr("");
        setRows(d.results);
      })
      .catch((e) => (e.status === 401 ? onUnauthorized() : setErr(e.message)));
  }, [onUnauthorized]);

  useEffect(load, [load]);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return (rows ?? []).filter((r) => r.at >= d.getTime()).length;
  }, [rows]);

  const filtered = useMemo(
    () =>
      (rows ?? []).filter(
        (r) => !q || [r.name, r.actName, r.stageName, r.actNameEn, r.email].some((s) => s?.toLowerCase().includes(q.toLowerCase())),
      ),
    [rows, q],
  );

  function downloadCsv() {
    const head = ["시간", "이름", "구분", "이메일", "그룹/활동명", "멤버명", "포지션", "컨셉", "팬덤", "데뷔형태", "성격", "데뷔무대", "추가문항"];
    const lines = (rows ?? []).map((r) =>
      [
        new Date(r.at).toLocaleString("ko-KR"),
        r.name,
        r.loginType === "google" ? "회원" : "비회원",
        r.email ?? "",
        r.actName,
        r.stageName,
        r.positionTitle,
        r.conceptTitle,
        r.fandomName,
        labelOf("debut", r.debut),
        labelOf("personality", r.personality),
        labelOf("stage", r.stage),
        (r.extras ?? []).map((e) => `${e.question}: ${e.answer}`).join(" / "),
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob(["﻿" + [head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `idolmaker_results_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  async function clearAll() {
    if (!confirm("통계 기록을 모두 지울까요? 되돌릴 수 없어요.")) return;
    try {
      await api("/api/admin/stats", { method: "DELETE" });
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "지우지 못했어요.");
    }
  }

  if (err) return <p className="text-pink">{err}</p>;
  if (!rows) return <p className="text-white/60">불러오는 중…</p>;

  const solo = rows.filter((r) => r.debut === "solo").length;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ["전체 데뷔", rows.length.toLocaleString()],
          ["오늘", today.toLocaleString()],
          ["그룹 : 솔로", `${rows.length - solo} : ${solo}`],
          ["동물 데뷔", rows.filter((r) => r.subject === "animal").length.toLocaleString()],
          ["회원 : 비회원", `${rows.filter((r) => r.loginType === "google").length} : ${rows.filter((r) => r.loginType !== "google").length}`],
        ].map(([k, v]) => (
          <div key={k} className="panel px-4 py-4">
            <p className="text-xs font-bold text-lilac">{k}</p>
            <p className="glow mt-1 font-display text-3xl">{v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {(["concept", "position", "personality", "stage"] as CoreRole[]).map((role) => (
          <Distribution key={role} role={role} rows={rows} />
        ))}
      </div>

      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-4 py-3">
          <h3 className="font-display text-lg">데뷔 기록</h3>
          <span className="text-xs text-white/50">최근 {rows.length}건 (최대 2,000건 보관)</span>
          <div className="flex-1" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="이름·그룹명 검색"
            className="w-44 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-sm outline-none focus:border-lilac"
          />
          <button onClick={load} className="rounded-full border border-white/30 px-3 py-1.5 text-sm font-bold hover:bg-white/10">
            새로고침
          </button>
          <button onClick={downloadCsv} disabled={!rows.length} className="rounded-full border border-white/30 px-3 py-1.5 text-sm font-bold hover:bg-white/10 disabled:opacity-40">
            CSV
          </button>
          <button onClick={clearAll} disabled={!rows.length} className="rounded-full border border-pink/60 px-3 py-1.5 text-sm font-bold text-pink hover:bg-pink/10 disabled:opacity-40">
            전체 삭제
          </button>
        </div>
        {filtered.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-white/50">아직 기록이 없어요.</p>
        ) : (
          <div className="max-h-[560px] overflow-auto pb-6">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="sticky top-0 bg-[#141a5c] text-xs text-white/60">
                <tr>
                  {["시간", "이름", "구분", "결과", "포지션", "컨셉", "성격", "데뷔 무대", "팬덤"].map((h) => (
                    <th key={h} className="px-3 py-2 font-bold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => (
                  <tr key={`${r.at}-${i}`} className="border-t border-white/5 hover:bg-white/5">
                    <td className="whitespace-nowrap px-3 py-2 text-white/60">{new Date(r.at).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" })}</td>
                    <td className="px-3 py-2 font-bold">{r.name}</td>
                    <td className="px-3 py-2">
                      {r.loginType === "google" && r.uid ? (
                        <button
                          type="button"
                          onClick={() => onOpenMember(r.uid!)}
                          aria-label={`회원 ${r.email ?? ""} 보관함 보기`}
                          className="group relative rounded-full bg-mint/20 px-2 py-0.5 text-[11px] font-bold text-mint hover:bg-mint/35"
                        >
                          회원
                          <span className="pointer-events-none absolute left-full top-1/2 z-30 ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/20 bg-[#141a5c] px-2.5 py-1.5 text-left text-[12px] font-bold text-white shadow-lg group-hover:block group-focus-visible:block">
                            {r.email || "이메일 정보 없음"}
                            <span className="mt-0.5 block text-[10.5px] font-normal text-white/60">클릭하면 보관함으로 이동</span>
                          </span>
                        </button>
                      ) : (
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white/60">비회원</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span className="font-bold">{r.actName}</span>
                      {r.debut === "group" && <span className="text-white/60"> · {r.stageName}</span>}
                      {r.subject === "animal" && <span className="ml-1 text-xs">🐾</span>}
                    </td>
                    <td className="px-3 py-2">{r.positionTitle}</td>
                    <td className="px-3 py-2">
                      {r.conceptTitle}
                      <span className="ml-1 text-xs text-white/50">({labelOf("concept", r.concept)})</span>
                    </td>
                    <td className="px-3 py-2">{labelOf("personality", r.personality)}</td>
                    <td className="px-3 py-2">{labelOf("stage", r.stage)}</td>
                    <td className="px-3 py-2">
                      <span className="mr-1.5 inline-block h-3 w-3 rounded-full border border-white/60 align-middle" style={{ background: r.colorHex }} />
                      {r.fandomName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

/** 설정 값별 분포 (가로 막대, 한 가지 색) */
function Distribution({ role, rows }: { role: CoreRole; rows: ResultRecord[] }) {
  const counts = Object.keys(CORE_VALUES[role]).map((v) => ({ v, n: rows.filter((r) => r[role] === v).length }));
  const max = Math.max(1, ...counts.map((c) => c.n));
  return (
    <div className="panel px-4 py-4">
      <h4 className="mb-3 text-sm font-bold text-lilac">{ROLE_LABEL[role]} 분포</h4>
      <ul className="flex flex-col gap-2">
        {counts.map(({ v, n }) => (
          <li key={v} className="group grid grid-cols-[96px_1fr_40px] items-center gap-2 text-sm" title={`${labelOf(role, v)}: ${n}명`}>
            <span className="truncate text-white/80">{labelOf(role, v)}</span>
            <span className="h-3 overflow-hidden rounded-full bg-white/10">
              <span className="block h-full rounded-full bg-gradient-to-r from-violet to-pink transition-[width] duration-500" style={{ width: `${(n / max) * 100}%` }} />
            </span>
            <span className="text-right font-bold tabular-nums">{n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────────────────── 질문 관리 ───────────────────────── */

function blankExtra(): Question {
  return {
    id: `extra_${Date.now()}`,
    role: "extra",
    title: "새 질문을 입력해 주세요",
    image: "",
    options: [
      { label: "답변 1", meaning: "" },
      { label: "답변 2", meaning: "" },
    ],
  };
}

function QuestionsEditor({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [list, setList] = useState<Question[] | null>(null);
  const [saved, setSaved] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ questions: Question[] }>("/api/admin/questions")
      .then((d) => {
        setList(d.questions);
        setSaved(JSON.stringify(d.questions));
      })
      .catch((e) => (e.status === 401 ? onUnauthorized() : setMsg({ ok: false, text: e.message })));
  }, [onUnauthorized]);

  const dirty = list !== null && JSON.stringify(list) !== saved;

  function update(i: number, patch: Partial<Question>) {
    setList((l) => l && l.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  }
  function updateOption(i: number, j: number, patch: Partial<Question["options"][number]>) {
    setList((l) => l && l.map((q, k) => (k === i ? { ...q, options: q.options.map((o, m) => (m === j ? { ...o, ...patch } : o)) } : q)));
  }
  function move(i: number, d: -1 | 1) {
    setList((l) => {
      if (!l) return l;
      const j = i + d;
      if (j < 0 || j >= l.length) return l;
      const next = [...l];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function save() {
    if (!list) return;
    setBusy(true);
    setMsg(null);
    try {
      const d = await api<{ questions: Question[] }>("/api/admin/questions", { method: "PUT", body: JSON.stringify({ questions: list }) });
      setList(d.questions);
      setSaved(JSON.stringify(d.questions));
      setMsg({ ok: true, text: "저장했어요! 지금부터 테스트에 바로 반영돼요." });
    } catch (e) {
      if ((e as { status?: number }).status === 401) return onUnauthorized();
      setMsg({ ok: false, text: e instanceof Error ? e.message : "저장하지 못했어요." });
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    if (!confirm("모든 질문을 처음 기본 질문 5개로 되돌릴까요?")) return;
    setBusy(true);
    try {
      const d = await api<{ questions: Question[] }>("/api/admin/questions", { method: "DELETE" });
      setList(d.questions);
      setSaved(JSON.stringify(d.questions));
      setMsg({ ok: true, text: "기본 질문으로 되돌렸어요." });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "되돌리지 못했어요." });
    } finally {
      setBusy(false);
    }
  }

  if (!list) return <p className="text-white/60">{msg?.text ?? "불러오는 중…"}</p>;

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="panel px-4 py-3 text-sm leading-relaxed text-white/75">
        <p>
          · <b className="text-white">핵심 질문 5개</b>(데뷔 형태·컨셉·포지션·성격·데뷔 무대)는 결과의 뼈대를 정해요. 문구는 자유롭게 바꾸고, 답변마다 어떤 설정으로 이어질지 골라 주세요. 지울 수는 없어요.
        </p>
        <p className="mt-1">
          · <b className="text-white">추가 질문</b>은 답변의 ‘의미’를 AI가 성격·입덕 포인트·모에화 캐릭터를 만들 때 참고해요.
        </p>
        <p className="mt-1">· 답변은 질문마다 2~{MAX_OPTIONS}개, 질문은 최대 12개까지 만들 수 있어요.</p>
      </div>

      {list.map((q, i) => (
        <QuestionCard
          key={q.id}
          q={q}
          index={i}
          total={list.length}
          onChange={(patch) => update(i, patch)}
          onOption={(j, patch) => updateOption(i, j, patch)}
          onMove={(d) => move(i, d)}
          onDelete={() => setList((l) => l && l.filter((_, k) => k !== i))}
        />
      ))}

      <button
        onClick={() => setList((l) => (l && l.length < 12 ? [...l, blankExtra()] : l))}
        disabled={list.length >= 12}
        className="rounded-2xl border-2 border-dashed border-white/30 py-4 font-bold text-white/70 hover:border-lilac hover:text-white disabled:opacity-40"
      >
        + 질문 추가
      </button>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#0a0d33]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3">
          {msg && <p className={`text-sm font-bold ${msg.ok ? "text-mint" : "text-pink"}`}>{msg.text}</p>}
          {!msg && dirty && <p className="text-sm text-butter">저장하지 않은 변경 사항이 있어요.</p>}
          <div className="flex-1" />
          <button onClick={reset} disabled={busy} className="rounded-full border border-white/30 px-4 py-2 text-sm font-bold hover:bg-white/10">
            기본 질문으로 되돌리기
          </button>
          <button onClick={save} disabled={busy || !dirty} className="cta rounded-full px-6 py-2 font-display">
            {busy ? "저장 중…" : "저장하기"}
          </button>
        </div>
      </div>
    </div>
  );
}

function QuestionCard({
  q,
  index,
  total,
  onChange,
  onOption,
  onMove,
  onDelete,
}: {
  q: Question;
  index: number;
  total: number;
  onChange: (patch: Partial<Question>) => void;
  onOption: (j: number, patch: Partial<Question["options"][number]>) => void;
  onMove: (d: -1 | 1) => void;
  onDelete: () => void;
}) {
  const core = q.role !== "extra";
  const values = core ? Object.entries(CORE_VALUES[q.role as CoreRole]) : [];
  return (
    <section className="panel p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-xl text-lilac">Q{index + 1}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${core ? "bg-violet/40" : "bg-mint/25 text-mint"}`}>{ROLE_LABEL[q.role as Role]}</span>
        <div className="flex-1" />
        <button onClick={() => onMove(-1)} disabled={index === 0} className="rounded-md px-2 py-1 text-sm hover:bg-white/10 disabled:opacity-30" aria-label="위로">
          ▲
        </button>
        <button onClick={() => onMove(1)} disabled={index === total - 1} className="rounded-md px-2 py-1 text-sm hover:bg-white/10 disabled:opacity-30" aria-label="아래로">
          ▼
        </button>
        {!core && (
          <button
            onClick={() => confirm("이 질문을 삭제할까요?") && onDelete()}
            className="rounded-md px-2 py-1 text-sm font-bold text-pink hover:bg-pink/10"
          >
            삭제
          </button>
        )}
      </div>

      <div className="mt-3 grid gap-4 md:grid-cols-[1fr_auto]">
        <div>
          <label className="text-xs font-bold text-white/60">질문 (줄바꿈 가능)</label>
          <textarea
            value={q.title}
            onChange={(e) => onChange({ title: e.target.value })}
            rows={2}
            maxLength={80}
            className="mt-1 w-full resize-none rounded-lg border border-white/25 bg-white/10 px-3 py-2 font-bold outline-none focus:border-lilac"
          />
        </div>
        <div>
          <p className="text-xs font-bold text-white/60">캐릭터 그림</p>
          <div className="mt-1 flex gap-1.5">
            <button
              onClick={() => onChange({ image: "" })}
              className={`flex h-12 w-12 items-center justify-center rounded-lg border text-[10px] ${q.image === "" ? "border-pink bg-pink/20" : "border-white/20"}`}
            >
              없음
            </button>
            {QUESTION_IMAGES.map((src) => (
              <button
                key={src}
                onClick={() => onChange({ image: src })}
                className={`h-12 w-12 rounded-lg border p-0.5 ${q.image === src ? "border-pink bg-pink/20" : "border-white/20"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <div className={`hidden gap-2 text-xs font-bold text-white/50 md:grid ${core ? "md:grid-cols-[1fr_150px_1fr_32px]" : "md:grid-cols-[1fr_1fr_32px]"}`}>
          <span>답변 버튼 문구</span>
          {core && <span>연결 설정</span>}
          <span>AI가 참고할 의미 {core ? "(비우면 기본값)" : ""}</span>
          <span />
        </div>
        {q.options.map((o, j) => (
          <div key={j} className={`grid gap-2 ${core ? "md:grid-cols-[1fr_150px_1fr_32px]" : "md:grid-cols-[1fr_1fr_32px]"}`}>
            <input
              value={o.label}
              onChange={(e) => onOption(j, { label: e.target.value })}
              maxLength={60}
              placeholder={`답변 ${j + 1}`}
              className="rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-sm outline-none focus:border-lilac"
            />
            {core && (
              <select
                value={o.value ?? ""}
                onChange={(e) => onOption(j, { value: e.target.value })}
                className="rounded-lg border border-white/25 bg-[#1a2070] px-2 py-2 text-sm outline-none focus:border-lilac"
              >
                <option value="">선택…</option>
                {values.map(([v, c]) => (
                  <option key={v} value={v}>
                    {c.label}
                  </option>
                ))}
              </select>
            )}
            <input
              value={o.meaning}
              onChange={(e) => onOption(j, { meaning: e.target.value })}
              maxLength={100}
              placeholder={core && o.value ? CORE_VALUES[q.role as CoreRole][o.value]?.meaning : "예) 활발하고 즉흥적인 타입"}
              className="rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-sm outline-none focus:border-lilac"
            />
            <button
              onClick={() => onChange({ options: q.options.filter((_, m) => m !== j) })}
              disabled={q.options.length <= 2}
              className="rounded-lg text-white/50 hover:bg-white/10 hover:text-pink disabled:opacity-30"
              aria-label={`${j + 1}번 답변 삭제`}
            >
              ✕
            </button>
          </div>
        ))}
        {q.options.length < MAX_OPTIONS && (
          <button
            onClick={() => onChange({ options: [...q.options, { label: "", meaning: "", ...(core ? { value: "" } : {}) }] })}
            className="self-start rounded-full border border-white/25 px-3 py-1 text-xs font-bold text-white/70 hover:bg-white/10"
          >
            + 답변 추가
          </button>
        )}
      </div>
    </section>
  );
}


/* ───────────────────────── 회원 관리 ───────────────────────── */

type Member = { uid: string; email: string; name: string; photoURL: string; createdAt: number; lastLoginAt: number; cardCount: number; isAdmin: boolean };
type MemberCard = { id: string; createdAt: number; actName: string; stageName: string; positionTitle: string; thumb: string };

function Members({ myEmail, focusUid, onUnauthorized }: { myEmail: string; focusUid: string | null; onUnauthorized: () => void }) {
  const [users, setUsers] = useState<Member[] | null>(null);
  const [admins, setAdmins] = useState<string[]>([]);
  const [newAdmin, setNewAdmin] = useState("");
  const [sel, setSel] = useState<Member | null>(null);
  const [cards, setCards] = useState<MemberCard[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(() => {
    Promise.all([api<{ users: Member[] }>("/api/admin/users"), api<{ emails: string[] }>("/api/admin/admins")])
      .then(([u, a]) => {
        setUsers(u.users);
        setAdmins(a.emails);
      })
      .catch((e) => ((e as { status?: number }).status === 403 ? onUnauthorized() : setMsg({ ok: false, text: e.message })));
  }, [onUnauthorized]);
  useEffect(load, [load]);

  // 통계에서 회원을 눌러 들어왔으면 그 회원의 보관함을 바로 열어요
  const focused = useRef(false);
  useEffect(() => {
    if (!users || !focusUid || focused.current) return;
    focused.current = true;
    const u = users.find((x) => x.uid === focusUid);
    if (!u) {
      queueMicrotask(() => setMsg({ ok: false, text: "이 회원 정보를 찾지 못했어요. (탈퇴했거나 기록이 지워졌을 수 있어요)" }));
      return;
    }
    queueMicrotask(() => void openUser(u));
  }, [users, focusUid]);

  const cardsRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (sel && focusUid === sel.uid) cardsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [sel, focusUid]);

  async function openUser(u: Member) {
    setSel(u);
    setCards(null);
    const d = await api<{ cards: MemberCard[] }>(`/api/admin/users/${u.uid}/cards`).catch(() => ({ cards: [] }));
    setCards(d.cards);
  }

  async function removeCard(c: MemberCard) {
    if (!sel || !confirm(`'${c.actName} ${c.stageName}' 카드를 삭제할까요? 회원의 보관함에서도 사라져요.`)) return;
    await api(`/api/admin/users/${sel.uid}/cards/${c.id}`, { method: "DELETE" });
    await openUser(sel);
    load();
  }

  async function saveAdmins(next: string[]) {
    try {
      const d = await api<{ emails: string[] }>("/api/admin/admins", { method: "PUT", body: JSON.stringify({ emails: next }) });
      setAdmins(d.emails);
      setNewAdmin("");
      setMsg({ ok: true, text: "관리자 목록을 저장했어요." });
      load();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "저장하지 못했어요." });
    }
  }

  if (!users) return <p className="text-white/60">{msg?.text ?? "불러오는 중…"}</p>;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          ["가입 회원", users.length.toLocaleString()],
          ["보관된 포토카드", users.reduce((n, u) => n + (u.cardCount ?? 0), 0).toLocaleString()],
          ["관리자", admins.length.toLocaleString()],
        ].map(([k, v]) => (
          <div key={k} className="panel px-4 py-4">
            <p className="text-xs font-bold text-lilac">{k}</p>
            <p className="glow mt-1 font-display text-3xl">{v}</p>
          </div>
        ))}
      </div>

      <section className="panel p-4">
        <h3 className="font-display text-lg">관리자 계정</h3>
        <p className="mt-1 text-xs text-white/60">여기 있는 Google 계정만 관리자 페이지에 들어올 수 있어요. 나머지 로그인 계정은 일반 회원(User)이에요.</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {admins.map((e) => (
            <li key={e} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm">
              {e}
              {e !== myEmail.toLowerCase() && (
                <button onClick={() => saveAdmins(admins.filter((x) => x !== e))} className="text-white/50 hover:text-pink" aria-label={`${e} 관리자 해제`}>
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (newAdmin.trim()) void saveAdmins([...admins, newAdmin.trim()]);
          }}
        >
          <input
            value={newAdmin}
            onChange={(e) => setNewAdmin(e.target.value)}
            placeholder="관리자로 추가할 Google 이메일"
            className="flex-1 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-sm outline-none focus:border-lilac"
          />
          <button className="rounded-full border border-white/30 px-4 text-sm font-bold hover:bg-white/10">추가</button>
        </form>
        {msg && <p className={`mt-2 text-sm font-bold ${msg.ok ? "text-mint" : "text-pink"}`}>{msg.text}</p>}
      </section>

      <section className="panel overflow-hidden">
        <div className="border-b border-white/10 px-4 py-3">
          <h3 className="font-display text-lg">회원 목록</h3>
        </div>
        {users.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-white/50">아직 Google로 로그인한 회원이 없어요.</p>
        ) : (
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="sticky top-0 bg-[#141a5c] text-xs text-white/60">
                <tr>
                  {["회원", "이메일", "권한", "보관함", "가입일", "최근 로그인"].map((h) => (
                    <th key={h} className="px-3 py-2 font-bold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr
                    key={u.uid}
                    onClick={() => openUser(u)}
                    className={`cursor-pointer border-t border-white/5 hover:bg-white/5 ${sel?.uid === u.uid ? "bg-white/10" : ""}`}
                  >
                    <td className="px-3 py-2">
                      <span className="flex items-center gap-2 font-bold">
                        {u.photoURL ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={u.photoURL} alt="" className="h-6 w-6 rounded-full" referrerPolicy="no-referrer" />
                        ) : (
                          <span className="h-6 w-6 rounded-full bg-white/20" />
                        )}
                        {u.name || "(이름 없음)"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-white/80">{u.email}</td>
                    <td className="px-3 py-2">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${u.isAdmin ? "bg-pink/30 text-pink" : "bg-white/10 text-white/70"}`}>
                        {u.isAdmin ? "Admin" : "User"}
                      </span>
                    </td>
                    <td className="px-3 py-2 tabular-nums">{u.cardCount ?? 0}/10</td>
                    <td className="px-3 py-2 text-white/60">{new Date(u.createdAt).toLocaleDateString("ko-KR")}</td>
                    <td className="px-3 py-2 text-white/60">{new Date(u.lastLoginAt).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {sel && (
        <section ref={cardsRef} className="panel scroll-mt-20 p-4">
          <h3 className="font-display text-lg">{sel.name || sel.email} 님의 보관함</h3>
          <p className="mt-0.5 text-xs text-white/70">{sel.email}</p>
          <p className="mt-1 text-xs text-white/60">부적절한 이미지가 있으면 삭제할 수 있어요.</p>
          {!cards ? (
            <p className="mt-4 text-sm text-white/60">불러오는 중…</p>
          ) : cards.length === 0 ? (
            <p className="mt-4 text-sm text-white/60">보관한 카드가 없어요.</p>
          ) : (
            <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
              {cards.map((c) => (
                <li key={c.id} className="text-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.thumb} alt="" className="aspect-[2/3] w-full rounded-lg border border-white/30 object-cover" />
                  <p className="mt-1 truncate font-bold">{c.stageName} · {c.actName}</p>
                  <p className="text-white/50">{new Date(c.createdAt).toLocaleDateString("ko-KR")}</p>
                  <button onClick={() => removeCard(c)} className="mt-1 font-bold text-pink hover:underline">
                    삭제
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
