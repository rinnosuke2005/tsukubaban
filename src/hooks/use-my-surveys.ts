"use client";

import { useEffect, useState } from "react";
import { fetchSessionUser, signOut, type SessionUser } from "@/lib/api/auth";
import {
  deleteMySurvey,
  fetchMySurveys,
  setMySurveyStopped,
} from "@/lib/api/surveys";
import type { MySurvey } from "@/lib/types/survey";

type UseMySurveysResult = {
  // null は未ログイン
  user: SessionUser | null;
  surveys: MySurvey[];
  isLoading: boolean;
  error: string | null;
  // 停止・再開・削除の実行中は true。二重に実行しないよう、操作を無効にするのに使う
  isMutating: boolean;
  logout: () => Promise<void>;
  setStopped: (id: string, stopped: boolean) => Promise<void>;
  remove: (id: string) => Promise<boolean>;
};

export function useMySurveys(): UseMySurveysResult {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [surveys, setSurveys] = useState<MySurvey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);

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

  // 停止・再開のあとの状態（再開しても実施日が過ぎていれば「終了」）は DB が決めるため、取り直す
  async function setStopped(id: string, stopped: boolean) {
    setError(null);
    setIsMutating(true);
    try {
      await setMySurveyStopped(id, stopped);
      setSurveys(await fetchMySurveys());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : stopped
            ? "募集の停止に失敗しました"
            : "募集の再開に失敗しました",
      );
    } finally {
      setIsMutating(false);
    }
  }

  // 削除できたかを返す。失敗したときは確認ダイアログを開いたままにするのに使う
  async function remove(id: string): Promise<boolean> {
    setError(null);
    setIsMutating(true);
    try {
      await deleteMySurvey(id);
      setSurveys((prev) => prev.filter((survey) => survey.id !== id));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "募集の削除に失敗しました");
      return false;
    } finally {
      setIsMutating(false);
    }
  }

  return {
    user,
    surveys,
    isLoading,
    error,
    isMutating,
    logout,
    setStopped,
    remove,
  };
}
