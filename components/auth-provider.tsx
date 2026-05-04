"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth, getDocument } from "@/lib/firebase";
import type { AuthContextValue, User } from "@/types";

const USERS_COLLECTION = "users";

const AuthReactContext = createContext<AuthContextValue | null>(null);

function isAdminRole(role: string): boolean {
  return role.trim().toLowerCase() === "admin";
}

async function loadUserProfile(fbUser: FirebaseUser): Promise<User> {
  const row = await getDocument<
    Pick<User, "name" | "email" | "role" | "signature">
  >(USERS_COLLECTION, fbUser.uid);

  return {
    id: fbUser.uid,
    name: row?.name ?? fbUser.displayName ?? "",
    email: row?.email ?? fbUser.email ?? "",
    role: row?.role ?? "user",
    signature: row?.signature ?? "",
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const profile = await loadUserProfile(fbUser);
        setUser(profile);
      } catch {
        setUser({
          id: fbUser.uid,
          name: fbUser.displayName ?? "",
          email: fbUser.email ?? "",
          role: "user",
          signature: "",
        });
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const isAdmin = user ? isAdminRole(user.role) : false;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAdmin,
      signIn,
      signOut,
    }),
    [user, loading, isAdmin, signIn, signOut]
  );

  return (
    <AuthReactContext.Provider value={value}>
      {children}
    </AuthReactContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthReactContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
