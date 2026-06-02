import React, { createContext, useContext, useEffect, useState } from "react";
import {
  type User,
  onAuthStateChanged,
  signInWithPopup,
  signInAnonymously,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  updateProfile,
  linkWithPopup,
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInAsGuest: () => Promise<void>;
  signOut: () => Promise<void>;
  linkGoogle: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  async function ensureUserDoc(u: User) {
    const ref = doc(db, "users", u.uid);
    await setDoc(
      ref,
      {
        displayName: u.displayName ?? "ゲスト",
        createdAt: serverTimestamp(),
        rank: 100,
        totalPosts: 0,
      },
      { merge: true }
    );
  }

  async function signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    await ensureUserDoc(result.user);
  }

  async function signInAsGuest() {
    const result = await signInAnonymously(auth);
    await updateProfile(result.user, { displayName: "ゲスト" });
    await ensureUserDoc(result.user);
  }

  async function signOut() {
    await firebaseSignOut(auth);
  }

  async function linkGoogle() {
    if (!auth.currentUser) return;
    const provider = new GoogleAuthProvider();
    const result = await linkWithPopup(auth.currentUser, provider);
    await ensureUserDoc(result.user);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, signInWithGoogle, signInAsGuest, signOut, linkGoogle }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
