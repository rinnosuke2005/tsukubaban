"use client";

import { useEffect, useState } from "react";
import { fetchSessionUser, type SessionUser } from "@/lib/api/auth";
import { fetchMySurvey } from "@/lib/api/surveys";
import type { Survey } from "@/lib/types/survey";

type UseMySurveyResult = {
  // null は未ログイン
  user: SessionUser | null;
  // 本人の募集でない場合と、存在しない場合は、どちらも null
  survey: Survey | null;
  isLoading: boolean;
  error: string | null;
};

// 編集画面用。未ログインのときは取得せず、本人の募集は DB の get_my_survey が絞り込む
export function useMySurvey(id: string): UseMySurveyResult {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      const sessionUser = await fetchSessionUser();
      if (ignore) return;
      setUser(sessionUser);
      if (!sessionUser) return;

      const data = await fetchMySurvey(id);
      if (!ignore) setSurvey(data);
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
  }, [id]);

  return { user, survey, isLoading, error };
}
