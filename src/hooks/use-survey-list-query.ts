"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  DEFAULT_SURVEY_FILTERS,
  isDefaultFilters,
  type SurveyFilters,
} from "@/lib/survey-filters";
import {
  readSurveyFilters,
  readSurveyPage,
  writeSurveyFilters,
  writeSurveyPage,
} from "@/lib/survey-list-query";

function updateQuery(
  update: (params: URLSearchParams) => void,
  mode: "push" | "replace",
) {
  const url = new URL(window.location.href);
  const previous = url.searchParams.toString();
  update(url.searchParams);
  if (url.searchParams.toString() === previous) return;

  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

export function useSurveyListQuery() {
  const searchParams = useSearchParams();
  const requestedPage = readSurveyPage(searchParams);
  const filters = useMemo(
    () => readSurveyFilters(searchParams),
    [searchParams],
  );

  const normalizePage = useCallback(
    (lastPage: number) => {
      updateQuery((params) => {
        if (params.toString() !== searchParams.toString()) return;
        writeSurveyPage(params, Math.min(requestedPage, lastPage));
      }, "replace");
    },
    [requestedPage, searchParams],
  );

  return {
    filters,
    requestedPage,
    normalizePage,
    setPage: (nextPage: number) => {
      updateQuery((params) => writeSurveyPage(params, nextPage), "push");
    },
    setFilter: <K extends keyof SurveyFilters>(
      key: K,
      value: SurveyFilters[K],
    ) => {
      updateQuery((params) => {
        writeSurveyFilters(params, {
          ...readSurveyFilters(params),
          [key]: value,
        });
      }, "push");
    },
    clearFilters: () => {
      updateQuery(
        (params) => writeSurveyFilters(params, DEFAULT_SURVEY_FILTERS),
        "push",
      );
    },
    isDefault: isDefaultFilters(filters),
  };
}
