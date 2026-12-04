"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  parseSavedSurveys,
  readSavedSurveysRaw,
  subscribeSavedSurveys,
  toggleSavedSurvey,
  type SavedSurvey,
} from "@/lib/saved-surveys";

type UseSavedSurveysResult = {
  // 保存した新しい順
  savedSurveys: SavedSurvey[];
  isSaved: (id: string) => boolean;
  toggle: (id: string) => void;
};

// サーバーでは localStorage を読めないため、ハイドレーションまでは未保存として描画する
const EMPTY: SavedSurvey[] = [];

// getSnapshot が毎回新しい配列を返すと無限に再描画されるため、
// 保存されている文字列が変わったときだけパースし直す
let cachedRaw: string | null = null;
let cachedSavedSurveys: SavedSurvey[] = EMPTY;

function getSnapshot(): SavedSurvey[] {
  const raw = readSavedSurveysRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSavedSurveys = parseSavedSurveys(raw);
  }
  return cachedSavedSurveys;
}

function getServerSnapshot(): SavedSurvey[] {
  return EMPTY;
}

export function useSavedSurveys(): UseSavedSurveysResult {
  const savedSurveys = useSyncExternalStore(
    subscribeSavedSurveys,
    getSnapshot,
    getServerSnapshot,
  );

  const savedIds = useMemo(
    () => new Set(savedSurveys.map((saved) => saved.id)),
    [savedSurveys],
  );

  const isSaved = useCallback((id: string) => savedIds.has(id), [savedIds]);

  return { savedSurveys, isSaved, toggle: toggleSavedSurvey };
}
