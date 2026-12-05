"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { clientAuth, googleSignIn, logout } from "@/lib/firebaseClient";

type AuthState = {
  /** Firebase 가 로그인 상태를 확인하는 중 */
  loading: boolean;
  user: User | null;
  isAdmin: boolean;
  cardCount: number;
  maxCards: number;
  signIn: () => Promise<User | null>;
  signOut: () => Promise<void>;
  /** 로그인했으면 ID 토큰을 붙여서 fetch */
  authFetch: (url: string, init?: RequestInit) => Promise<Response>;
  /** 서버에서 권한·보관함 개수를 다시 불러와요 */
  refresh: () => Promise<void>;
  setCardCount: (n: number) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("AuthProvider 안에서만 쓸 수 있어요.");
  return ctx;
}

async function withToken(user: User | null, url: string, init?: RequestInit) {
  const send = async (forceRefresh: boolean) => {
    const headers = new Headers(init?.headers);
    if (!headers.has("Content-Type") && init?.body) headers.set("Content-Type", "application/json");
    if (user) headers.set("Authorization", `Bearer ${await user.getIdToken(forceRefresh)}`);
    return fetch(url, { cache: "no-store", ...init, headers });
  };
  const res = await send(false);
  // 기기 시계가 틀리면 브라우저가 이미 만료된 토큰을 "아직 유효"하다고 보고 보낼 수 있어요.
  // 서버가 401 을 주면 토큰을 새로 받아서 한 번만 다시 시도해요.
  if (res.status === 401 && user) return send(true);
  return res;
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [cardCount, setCardCount] = useState(0);
  const [maxCards, setMaxCards] = useState(10);

  const sync = useCallback(async (u: User | null) => {
    if (!u) {
      setIsAdmin(false);
      setCardCount(0);
      return;
    }
    try {
      const res = await withToken(u, "/api/me", { method: "POST" });
      const d = await res.json();
      if (res.ok) {
        setIsAdmin(!!d.isAdmin);
        setCardCount(d.cardCount ?? 0);
        setMaxCards(d.maxCards ?? 10);
      }
    } catch {
      /* 네트워크 오류는 무시 (다음 요청에서 다시 확인) */
    }
  }, []);

  useEffect(() => {
    return onAuthStateChanged(clientAuth(), async (u) => {
      setUser(u);
      await sync(u);
      setLoading(false);
    });
  }, [sync]);

  const value = useMemo<AuthState>(
    () => ({
      loading,
      user,
      isAdmin,
      cardCount,
      maxCards,
      signIn: async () => {
        const cred = await googleSignIn();
        setUser(cred.user);
        await sync(cred.user);
        return cred.user;
      },
      signOut: async () => {
        await logout();
      },
      authFetch: (url, init) => withToken(clientAuth().currentUser, url, init),
      refresh: () => sync(clientAuth().currentUser),
      setCardCount,
    }),
    [loading, user, isAdmin, cardCount, maxCards, sync],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** 로그인 팝업이 닫혔을 때 등 사용자가 취소한 경우는 오류로 보지 않아요 */
export function isCancelled(err: unknown) {
  const code = (err as { code?: string })?.code ?? "";
  return code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request";
}
