import type { AnswerMethod, Survey, SurveySummary } from "@/lib/types/survey";

export type SurveyFilters = {
  answerMethod: "all" | AnswerMethod;
  // 謝礼は絞り込みではなく並び替え。none は取得順（新しい順）
  sort: "none" | "reward_desc";
  // 参加したい日（"YYYY-MM-DD"）。空配列は指定なし
  dates: string[];
};

export const DEFAULT_SURVEY_FILTERS: SurveyFilters = {
  answerMethod: "all",
  sort: "none",
  dates: [],
};

export function isDefaultFilters(filters: SurveyFilters): boolean {
  return (
    filters.answerMethod === DEFAULT_SURVEY_FILTERS.answerMethod &&
    filters.sort === DEFAULT_SURVEY_FILTERS.sort &&
    filters.dates.length === 0
  );
}

// answerMethod が null（未設定）の募集は、回答方法を指定したときは除外する。
// 参加したい日は、どれか1日でも実施日に含まれていれば表示する。
// 実施日が空の募集は日程の指定がないため、どの日を選んでも表示する
export function matchesFilters(
  survey: Pick<Survey, "answerMethod" | "availableDates">,
  filters: SurveyFilters,
): boolean {
  if (
    filters.answerMethod !== "all" &&
    survey.answerMethod !== filters.answerMethod
  ) {
    return false;
  }

  if (
    filters.dates.length > 0 &&
    survey.availableDates.length > 0 &&
    !filters.dates.some((date) => survey.availableDates.includes(date))
  ) {
    return false;
  }

  return true;
}

// 謝礼の金額が高い順に並べ替える。金額が未設定（null）の募集は末尾に置く。
// Array.prototype.sort は安定なので、同額は取得順（新しい順）のまま残る
export function sortSurveys<T extends Pick<SurveySummary, "rewardAmount">>(
  surveys: T[],
  sort: SurveyFilters["sort"],
): T[] {
  if (sort !== "reward_desc") return surveys;
  return [...surveys].sort((a, b) => {
    if (a.rewardAmount === b.rewardAmount) return 0;
    if (a.rewardAmount === null) return 1;
    if (b.rewardAmount === null) return -1;
    return b.rewardAmount - a.rewardAmount;
  });
}
