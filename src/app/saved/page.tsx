"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { BackLink } from "@/components/back-link";
import { Header } from "@/components/header";
import { SurveyCard } from "@/components/survey-card";
import { useSavedSurveys } from "@/hooks/use-saved-surveys";
import { useSurveys } from "@/hooks/use-surveys";
import { pruneSavedSurveys } from "@/lib/saved-surveys";
import type { SurveySummary } from "@/lib/types/survey";

export default function SavedSurveysPage() {
  const { surveys, isLoading, error } = useSurveys();
  const { savedSurveys } = useSavedSurveys();

  // 保存した新しい順に並べる。削除された募集は get_surveys に含まれないため表示しない
  const savedSurveyItems = useMemo(() => {
    const byId = new Map(surveys.map((survey) => [survey.id, survey]));
    return savedSurveys
      .map((saved) => byId.get(saved.id))
      .filter((survey): survey is SurveySummary => survey !== undefined);
  }, [surveys, savedSurveys]);

  // 取得に成功したときだけ、削除された募集の ID を保存から消してヘッダーの件数と揃える。
  // 保存の変更では再実行しないよう、依存に savedSurveys は入れない
  useEffect(() => {
    if (isLoading || error) return;
    pruneSavedSurveys(
      surveys.map((survey) => survey.id),
      Date.now(),
    );
  }, [surveys, isLoading, error]);

  return (
    <div className="text-foreground min-h-screen bg-white">
      <Header />

      <main className="px-4 pt-2 pb-6 sm:px-8 lg:px-30">
        <BackLink />

        <div className="mt-2 mb-6 flex flex-col gap-1">
          <h1 className="text-2xl font-bold">保存した募集</h1>
          <p className="text-muted-foreground text-sm">
            ブックマークはこのブラウザにのみ保存されます。別の端末やブラウザでは表示されません。
          </p>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground text-base">読み込み中...</p>
        ) : error ? (
          <p className="text-destructive text-base">{error}</p>
        ) : savedSurveyItems.length === 0 ? (
          <div className="flex flex-col items-start gap-2">
            <p className="text-muted-foreground text-base">
              保存した募集はありません
            </p>
            <Link
              href="/"
              className="text-base font-medium text-purple-700 underline-offset-4 hover:underline"
            >
              募集一覧から探す
            </Link>
          </div>
        ) : (
          <ul className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {savedSurveyItems.map((survey) => (
              <li key={survey.id}>
                <SurveyCard survey={survey} />
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
