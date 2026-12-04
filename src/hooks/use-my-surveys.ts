"use client";

import { useEffect, useState } from "react";
import { fetchSessionUser, signOut, type SessionUser } from "@/lib/api/auth";
import { fetchMySurveys } from "@/lib/api/surveys";
import type { MySurvey } from "@/lib/types/survey";

type UseMySurveysResult = {
  // null は未ログイン
  user: SessionUser | null;
  surveys: MySurvey[];
  isLoading: boolean;
  error: string | null;
  logout: () => Promise<void>;
};

export function useMySurveys(): UseMySurveysResult {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [surveys, setSurveys] = useState<MySurvey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      const sessionUser = await fetchSessionUser();
      if (ignore) return;
      setUser(sessionUser);
      if (!sessionUser) return;

      const data = await fetchMySurveys();
      if (!ignore) setSurveys(data);
    }

    load()
      .catch((err: unknown) => {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : "募集の取得に失敗しました",
          );
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  async function logout() {
    setError(null);
    try {
      await signOut();
      setUser(null);
      setSurveys([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ログアウトに失敗しました");
    }
  }

  return { user, surveys, isLoading, error, logout };
}
