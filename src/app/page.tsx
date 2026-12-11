"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Header } from "@/components/header";
import { SurveyCard } from "@/components/survey-card";
import { SurveyFilterBar } from "@/components/survey-filter-bar";
import { SurveyPagination } from "@/components/survey-pagination";
import { useSurveyListQuery } from "@/hooks/use-survey-list-query";
import { useSurveys } from "@/hooks/use-surveys";
import { matchesFilters, sortSurveys } from "@/lib/survey-filters";

const PAGE_SIZE = 30;

function SurveyListLoading() {
  return <p className="text-muted-foreground text-base">読み込み中...</p>;
}

function SurveyResults() {
  const { surveys, isLoading, error } = useSurveys();
  const {
    filters,
    setFilter,
    clearFilters,
    isDefault,
    requestedPage,
    normalizePage,
    setPage,
  } = useSurveyListQuery();
  const resultsStart = useRef<HTMLParagraphElement>(null);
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

  const total = filteredSurveys.length;
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, lastPage);
  const start = (page - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, total);

  useEffect(() => {
    if (!isLoading && !error) normalizePage(lastPage);
  }, [error, isLoading, lastPage, normalizePage]);

  function changePage(nextPage: number) {
    if (nextPage === page) return;
    setPage(nextPage);
    resultsStart.current?.focus({ preventScroll: true });
    resultsStart.current?.scrollIntoView({ block: "start" });
  }

  return (
    <>
      <SurveyFilterBar
        filters={filters}
        setFilter={setFilter}
        clearFilters={clearFilters}
        isDefault={isDefault}
      />

      {isLoading ? (
        <SurveyListLoading />
      ) : error ? (
        <p className="text-destructive text-base">{error}</p>
      ) : surveys.length === 0 ? (
        <p className="text-muted-foreground text-base">まだ募集はありません</p>
      ) : total === 0 ? (
        <p className="text-muted-foreground text-base">
          条件に一致する募集はありません
        </p>
      ) : (
        <>
          <p
            ref={resultsStart}
            tabIndex={-1}
            role="status"
            className="text-muted-foreground mb-3 scroll-mt-4 text-sm"
          >
            全{total}件中 {start + 1}〜{end}件
          </p>
          <ul className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSurveys.slice(start, end).map((survey) => (
              <li key={survey.id}>
                <SurveyCard survey={survey} />
              </li>
            ))}
          </ul>
          {lastPage > 1 && (
            <SurveyPagination
              page={page}
              lastPage={lastPage}
              onPageChange={changePage}
            />
          )}
        </>
      )}
    </>
  );
}

export default function Home() {
  return (
    <div className="text-foreground min-h-screen bg-white">
      <Header />

      <main className="px-4 py-6 sm:px-8 lg:px-30">
        <Suspense fallback={<SurveyListLoading />}>
          <SurveyResults />
        </Suspense>
      </main>
    </div>
  );
}
