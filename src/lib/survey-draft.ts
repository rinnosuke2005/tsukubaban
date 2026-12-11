import {
  ANSWER_METHOD_LABELS,
  CONTACT_TYPE_LABELS,
  type AnswerMethod,
  type ContactType,
  type Survey,
} from "@/lib/types/survey";

// Google ログインでページを離れると入力が消えるため、戻ってくるまで一時的に退避する
const DRAFT_KEY = "survey-form-draft";

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string");
}

function isContactType(value: unknown): value is ContactType {
  return typeof value === "string" && Object.hasOwn(CONTACT_TYPE_LABELS, value);
}

function isAnswerMethod(value: unknown): value is AnswerMethod {
  return (
    typeof value === "string" && Object.hasOwn(ANSWER_METHOD_LABELS, value)
  );
}

// 形が崩れた値を復元すると描画で落ちるため、破棄する
function parseDraft(raw: string): Survey | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;

  const v = value as Record<string, unknown>;
  if (
    typeof v.title !== "string" ||
    typeof v.recruiterName !== "string" ||
    typeof v.affiliation !== "string" ||
    !isContactType(v.contactType) ||
    typeof v.contactValue !== "string" ||
    typeof v.description !== "string" ||
    !isStringArray(v.requirements) ||
    !isStringArray(v.preferredRequirements) ||
    !(v.hasReward === null || typeof v.hasReward === "boolean") ||
    typeof v.rewardDetail !== "string" ||
    !(v.rewardAmount === null || typeof v.rewardAmount === "number") ||
    !(v.answerMethod === null || isAnswerMethod(v.answerMethod)) ||
    !isStringArray(v.availableDates)
  ) {
    return null;
  }

  return {
    title: v.title,
    recruiterName: v.recruiterName,
    affiliation: v.affiliation,
    contactType: v.contactType,
    contactValue: v.contactValue,
    description: v.description,
    requirements: v.requirements,
    preferredRequirements: v.preferredRequirements,
    hasReward: v.hasReward,
    rewardDetail: v.rewardDetail,
    rewardAmount: v.rewardAmount,
    answerMethod: v.answerMethod,
    availableDates: v.availableDates,
  };
}

export function saveSurveyDraft(survey: Survey): void {
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(survey));
}

// 復元は一度きりにするため、読み出したら削除する
export function takeSurveyDraft(): Survey | null {
  const raw = sessionStorage.getItem(DRAFT_KEY);
  if (raw === null) return null;
  sessionStorage.removeItem(DRAFT_KEY);
  return parseDraft(raw);
}
