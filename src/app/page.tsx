"use client";

import { useMemo } from "react";
import { Header } from "@/components/header";
import { SurveyCard } from "@/components/survey-card";
import { SurveyFilterBar } from "@/components/survey-filter-bar";
import { useSurveyFilters } from "@/hooks/use-survey-filters";
import { useSurveys } from "@/hooks/use-surveys";
import { matchesFilters, sortSurveys } from "@/lib/survey-filters";

export default function Home() {
  const { surveys, isLoading, error } = useSurveys();

  const { filters, setFilter, clearFilters, isDefault } = useSurveyFilters();

  const filteredSurveys = useMemo(
    () =>
      // 謝礼の並び替えのあと、安定ソートで受付中でない募集（終了・停止）を末尾へ移す
      sortSurveys(
        surveys.filter((survey) => matchesFilters(survey, filters)),
        filters.sort,
      ).sort(
        (a, b) => Number(a.status !== "open") - Number(b.status !== "open"),
      ),
    [surveys, filters],
  );

  return (
    <div className="text-foreground min-h-screen bg-white">
      <Header />

      <main className="px-4 py-6 sm:px-8 lg:px-30">
        <SurveyFilterBar
          filters={filters}
          setFilter={setFilter}
          clearFilters={clearFilters}
          isDefault={isDefault}
        />

        {isLoading ? (
          <p className="text-muted-foreground text-base">読み込み中...</p>
        ) : error ? (
          <p className="text-destructive text-base">{error}</p>
        ) : surveys.length === 0 ? (
          <p className="text-muted-foreground text-base">
            まだ募集はありません
          </p>
        ) : filteredSurveys.length === 0 ? (
          <p className="text-muted-foreground text-base">
            条件に一致する募集はありません
          </p>
        ) : (
          <ul className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredSurveys.map((survey) => (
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
