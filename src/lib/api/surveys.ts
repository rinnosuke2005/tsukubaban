import { supabase } from "@/lib/supabase/client";
import type {
  AnswerMethod,
  ContactType,
  MySurvey,
  PublicSurvey,
  Survey,
  SurveyStatus,
  SurveySummary,
} from "@/lib/types/survey";

// surveys テーブルの行から、一覧に出す列だけを取り出したもの
type SurveyFieldsRow = {
  id: string;
  title: string;
  recruiter_name: string;
  affiliation: string;
  requirements: string[];
  has_reward: boolean | null;
  reward_detail: string | null;
  reward_amount: number | null;
  answer_method: AnswerMethod | null;
  available_dates: string[];
};

type SurveySummaryRow = SurveyFieldsRow & { status: SurveyStatus };

type SurveyRow = SurveyFieldsRow & {
  contact_type: ContactType;
  contact_value: string;
  description: string;
  preferred_requirements: string[];
  created_at: string;
};

// get_survey は、受付中以外の募集の連絡先を null で返す
type PublicSurveyRow = Omit<SurveyRow, "contact_type" | "contact_value"> & {
  contact_type: ContactType | null;
  contact_value: string | null;
  status: SurveyStatus;
};

type MySurveyRow = {
  id: string;
  title: string;
  answer_method: AnswerMethod | null;
  created_at: string;
  status: SurveyStatus;
};

type SurveyInput = Pick<
  Survey,
  | "title"
  | "recruiterName"
  | "affiliation"
  | "contactType"
  | "contactValue"
  | "description"
  | "requirements"
  | "preferredRequirements"
  | "hasReward"
  | "rewardDetail"
  | "rewardAmount"
  | "answerMethod"
  | "availableDates"
>;

function toSurveyFields(row: SurveyFieldsRow) {
  return {
    id: row.id,
    title: row.title,
    recruiterName: row.recruiter_name,
    affiliation: row.affiliation,
    requirements: row.requirements ?? [],
    hasReward: row.has_reward,
    rewardDetail: row.reward_detail ?? "",
    rewardAmount: row.reward_amount,
    answerMethod: row.answer_method,
    availableDates: row.available_dates ?? [],
  };
}

function toSurveySummary(row: SurveySummaryRow): SurveySummary {
  return { ...toSurveyFields(row), status: row.status };
}

function toSurvey(row: SurveyRow): Survey {
  return {
    ...toSurveyFields(row),
    contactType: row.contact_type,
    contactValue: row.contact_value,
    description: row.description ?? "",
    preferredRequirements: row.preferred_requirements ?? [],
    createdAt: row.created_at,
  };
}

function toPublicSurvey(row: PublicSurveyRow): PublicSurvey {
  return {
    ...toSurveyFields(row),
    contactType: row.contact_type,
    contactValue: row.contact_value,
    description: row.description ?? "",
    preferredRequirements: row.preferred_requirements ?? [],
    createdAt: row.created_at,
    status: row.status,
  };
}

// create_survey と update_my_survey は、同じ入力項目を同じ引数名で受け取る
function toSurveyParams(survey: SurveyInput) {
  return {
    p_title: survey.title,
    p_recruiter_name: survey.recruiterName,
    p_affiliation: survey.affiliation,
    p_contact_type: survey.contactType,
    p_contact_value: survey.contactValue,
    p_description: survey.description,
    p_requirements: survey.requirements,
    p_preferred_requirements: survey.preferredRequirements,
    p_has_reward: survey.hasReward,
    p_reward_detail: survey.rewardDetail,
    p_reward_amount: survey.rewardAmount,
    p_answer_method: survey.answerMethod,
    p_available_dates: survey.availableDates,
  };
}

export async function fetchSurveys(): Promise<SurveySummary[]> {
  const { data, error } = await supabase.rpc("get_surveys");

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as SurveySummaryRow[]).map(toSurveySummary);
}

export async function fetchSurvey(id: string): Promise<PublicSurvey | null> {
  const { data, error } = await supabase.rpc("get_survey", { p_id: id });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as PublicSurveyRow[];
  return rows.length > 0 ? toPublicSurvey(rows[0]) : null;
}

export async function fetchMySurveys(): Promise<MySurvey[]> {
  const { data, error } = await supabase.rpc("get_my_surveys");

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as MySurveyRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    answerMethod: row.answer_method,
    createdAt: row.created_at,
    status: row.status,
  }));
}

// 編集画面の初期値。本人の募集でなければ null（他人の募集と存在しない募集を区別しない）
export async function fetchMySurvey(id: string): Promise<Survey | null> {
  const { data, error } = await supabase.rpc("get_my_survey", { p_id: id });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as SurveyRow[];
  return rows.length > 0 ? toSurvey(rows[0]) : null;
}

export async function createSurvey(survey: SurveyInput): Promise<Survey> {
  const { data, error } = await supabase.rpc(
    "create_survey",
    toSurveyParams(survey),
  );

  if (error) {
    throw new Error(error.message);
  }

  return toSurvey(data as SurveyRow);
}

export async function updateMySurvey(
  id: string,
  survey: SurveyInput,
): Promise<void> {
  const { error } = await supabase.rpc("update_my_survey", {
    p_id: id,
    ...toSurveyParams(survey),
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function setMySurveyStopped(
  id: string,
  stopped: boolean,
): Promise<void> {
  const { error } = await supabase.rpc("set_my_survey_stopped", {
    p_id: id,
    p_stopped: stopped,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteMySurvey(id: string): Promise<void> {
  const { error } = await supabase.rpc("delete_my_survey", { p_id: id });

  if (error) {
    throw new Error(error.message);
  }
}
