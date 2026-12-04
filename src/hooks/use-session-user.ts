"use client";

import { useEffect, useState } from "react";
import { subscribeSessionUser, type SessionUser } from "@/lib/api/auth";

// undefined はログイン状態の確認中、null は未ログイン
export function useSessionUser(): SessionUser | null | undefined {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => subscribeSessionUser(setUser), []);

  return user;
}
