import type { SurveyFilters } from "@/lib/survey-filters";

type SearchParams = Pick<URLSearchParams, "get" | "getAll">;

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export function readSurveyFilters(params: SearchParams): SurveyFilters {
  const method = params.get("method");
  const sort = params.get("sort");
  return {
    answerMethod:
      method === "online" || method === "in_person" ? method : "all",
    sort: sort === "reward_desc" ? sort : "none",
    dates: [...new Set(params.getAll("date").filter(isValidDate))].sort(),
  };
}

export function readSurveyPage(params: SearchParams): number {
  const [value, duplicate] = params.getAll("page");
  if (!value || duplicate !== undefined || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export function writeSurveyPage(params: URLSearchParams, page: number) {
  if (page === 1) params.delete("page");
  else params.set("page", String(page));
}

export function writeSurveyFilters(
  params: URLSearchParams,
  filters: SurveyFilters,
) {
  writeSurveyPage(params, 1);
  params.delete("method");
  params.delete("sort");
  params.delete("date");

  if (filters.answerMethod !== "all")
    params.set("method", filters.answerMethod);
  if (filters.sort !== "none") params.set("sort", filters.sort);
  for (const date of [...new Set(filters.dates)].sort())
    params.append("date", date);
}
