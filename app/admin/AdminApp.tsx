"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CORE_VALUES,
  MAX_OPTIONS,
  QUESTION_IMAGES,
  ROLE_LABEL,
  type CoreRole,
  type Question,
  type Role,
} from "@/lib/quiz";
import type { ResultRecord } from "@/lib/store";

type Tab = "stats" | "questions";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "요청에 실패했어요."), { status: res.status });
  return data as T;
}

export default function AdminApp() {
  const [state, setState] = useState<"loading" | "login" | "ready">("loading");
  const [store, setStore] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [tab, setTab] = useState<Tab>("stats");

  useEffect(() => {
    api<{ loggedIn: boolean; configured: boolean; store: boolean }>("/api/admin/login")
      .then((d) => {
        setStore(d.store);
        setConfigured(d.configured);
        setState(d.loggedIn ? "ready" : "login");
      })
      .catch(() => setState("login"));
  }, []);

  async function logout() {
    await api("/api/admin/login", { method: "DELETE" }).catch(() => {});
    setState("login");
  }

  return (
    <div className="min-h-screen w-full flex-1 bg-[#0a0d33] text-white">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0a0d33]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3">
          <Link href="/" className="text-sm font-bold text-white/60 hover:text-white">
            ← 테스트로
          </Link>
          <h1 className="glow font-display text-xl">IDOL MAKER 관리자</h1>
          <div className="flex-1" />
          {state === "ready" && (
            <>
              <nav className="flex rounded-full bg-white/10 p-1 text-sm font-bold">
                {(["stats", "questions"] as Tab[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`rounded-full px-4 py-1.5 ${tab === t ? "bg-gradient-to-r from-pink to-violet" : "text-white/70 hover:text-white"}`}
                  >
                    {t === "stats" ? "통계" : "질문 관리"}
                  </button>
                ))}
              </nav>
              <button onClick={logout} className="text-sm font-bold text-white/60 hover:text-white">
                로그아웃
              </button>
            </>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8">
        {state === "ready" && !store && (
          <div className="mb-6 rounded-xl border border-butter/60 bg-butter/10 px-4 py-3 text-sm text-butter">
            저장소(Firestore)에 연결되지 않았어요. 통계가 쌓이지 않고 질문 편집도 저장되지 않아요. Firebase App Hosting 에서 실행하거나, 로컬에서는 .env.local 의 GOOGLE_APPLICATION_CREDENTIALS 를 확인해 주세요.
          </div>
        )}
        {state === "loading" && <p className="text-center text-white/60">불러오는 중…</p>}
        {state === "login" && (
          <Login
            configured={configured}
            onDone={(s) => {
              setStore(s);
              setState("ready");
            }}
          />
        )}
        {state === "ready" && tab === "stats" && <Stats onUnauthorized={() => setState("login")} />}
        {state === "ready" && tab === "questions" && <QuestionsEditor onUnauthorized={() => setState("login")} />}
      </main>
    </div>
  );
}

/* ───────────────────────── 로그인 ───────────────────────── */

function Login({ configured, onDone }: { configured: boolean; onDone: (store: boolean) => void }) {
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const d = await api<{ store: boolean }>("/api/admin/login", { method: "POST", body: JSON.stringify({ password }) });
      onDone(d.store);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "로그인하지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel mx-auto mt-10 max-w-sm p-6">
      <p className="text-center text-[11px] font-bold tracking-[0.3em] text-lilac">ADMIN</p>
      <h2 className="glow mt-1 text-center font-display text-2xl">관리자 로그인</h2>
      {!configured && (
        <p className="mt-4 rounded-lg bg-butter/10 px-3 py-2 text-xs text-butter">
          서버에 ADMIN_PASSWORD 비밀값이 없어요. firebase apphosting:secrets:set ADMIN_PASSWORD 로 등록한 뒤 다시 배포해 주세요.
        </p>
      )}
      <label className="mt-6 block text-sm font-bold text-white/80" htmlFor="pw">
        비밀번호
      </label>
      <input
        id="pw"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoFocus
        autoComplete="current-password"
        className="mt-2 w-full rounded-lg border border-white/30 bg-white/10 px-3 py-2.5 outline-none focus:border-lilac"
      />
      {err && <p className="mt-3 text-sm font-bold text-pink">{err}</p>}
      <button disabled={!password || busy} className="cta mt-6 w-full rounded-full py-3 font-display text-lg">
        {busy ? "확인 중…" : "들어가기"}
      </button>
    </form>
  );
}

/* ───────────────────────── 통계 ───────────────────────── */

function labelOf(role: CoreRole, value: string) {
  return CORE_VALUES[role][value]?.label ?? value;
}

function Stats({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [rows, setRows] = useState<ResultRecord[] | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");

  const load = useCallback(() => {
    api<{ results: ResultRecord[] }>("/api/admin/stats")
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
        (r) => !q || [r.name, r.actName, r.stageName, r.actNameEn].some((s) => s?.toLowerCase().includes(q.toLowerCase())),
      ),
    [rows, q],
  );

  function downloadCsv() {
    const head = ["시간", "이름", "그룹/활동명", "멤버명", "포지션", "컨셉", "팬덤", "데뷔형태", "성격", "데뷔무대", "추가문항"];
    const lines = (rows ?? []).map((r) =>
      [
        new Date(r.at).toLocaleString("ko-KR"),
        r.name,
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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["전체 데뷔", rows.length.toLocaleString()],
          ["오늘", today.toLocaleString()],
          ["그룹 : 솔로", `${rows.length - solo} : ${solo}`],
          ["동물 데뷔", rows.filter((r) => r.subject === "animal").length.toLocaleString()],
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
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="sticky top-0 bg-[#141a5c] text-xs text-white/60">
                <tr>
                  {["시간", "이름", "결과", "포지션", "컨셉", "성격", "데뷔 무대", "팬덤"].map((h) => (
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

