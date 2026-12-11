export type ContactType = "url" | "email" | "phone";

export type AnswerMethod = "online" | "in_person";

// open: 受付中 / ended: 実施日がすべて過ぎた / stopped: 投稿者が受付を止めた。
export type SurveyStatus = "open" | "ended" | "stopped";

export type Survey = {
  id?: string;
  title: string;
  recruiterName: string;
  affiliation: string;
  contactType: ContactType;
  contactValue: string;
  description: string;
  requirements: string[];
  preferredRequirements: string[];
  hasReward: boolean | null;
  rewardDetail: string;
  // 謝礼の総額（円）。時給などは受け付けない。既存行や謝礼なしは null
  rewardAmount: number | null;
  // 既存行は未設定（null）の場合がある
  answerMethod: AnswerMethod | null;
  // "YYYY-MM-DD" 形式の昇順。空配列は日程の指定なし
  availableDates: string[];
  createdAt?: string;
};

// 一覧の取得では、連絡先など詳細ページでしか使わない項目を返さない。
// 取得した募集には必ず id があるため、リンクやブックマークで使えるよう必須にする
export type SurveySummary = Pick<
  Survey,
  | "title"
  | "recruiterName"
  | "affiliation"
  | "requirements"
  | "hasReward"
  | "rewardDetail"
  | "rewardAmount"
  | "answerMethod"
  | "availableDates"
> & { id: string; status: SurveyStatus };

// 詳細ページ用。受付中以外は DB が連絡先を返さない
export type PublicSurvey = Omit<Survey, "contactType" | "contactValue"> & {
  contactType: ContactType | null;
  contactValue: string | null;
  status: SurveyStatus;
};

export type MySurvey = Required<
  Pick<Survey, "id" | "title" | "answerMethod" | "createdAt">
> & { status: SurveyStatus };

export const SURVEY_STATUS_LABELS: Record<
  Exclude<SurveyStatus, "open">,
  string
> = {
  ended: "募集終了",
  stopped: "募集停止",
};

export const CONTACT_TYPE_LABELS: Record<ContactType, string> = {
  url: "URL",
  email: "メール",
  phone: "電話",
};

export const ANSWER_METHOD_LABELS: Record<AnswerMethod, string> = {
  online: "オンライン",
  in_person: "対面",
};

// 既存行は hasReward が null（未設定）のため、表示しない場合は null を返す
export function formatReward(
  survey: Pick<Survey, "hasReward" | "rewardDetail" | "rewardAmount">,
): string | null {
  if (survey.hasReward === null) return null;
  if (!survey.hasReward) return "なし";
  const parts = [
    survey.rewardAmount !== null
      ? `${survey.rewardAmount.toLocaleString("ja-JP")}円`
      : "",
    survey.rewardDetail,
  ].filter((part) => part !== "");
  // 金額・内容がない旧データだけは、謝礼ありであることを示す
  return parts.length > 0 ? parts.join("・") : "あり";
}
