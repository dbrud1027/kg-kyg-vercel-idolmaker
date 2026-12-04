"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, type Auth } from "firebase/auth";
import { firebaseConfig } from "./firebaseConfig";

/** 브라우저용 Firebase (Google 로그인에만 사용, 데이터는 서버 API 로) */
let auth: Auth | null = null;

export function clientAuth(): Auth {
  if (!auth) {
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
  }
  return auth;
}

export async function googleSignIn() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return signInWithPopup(clientAuth(), provider);
}

export async function logout() {
  await signOut(clientAuth());
}
