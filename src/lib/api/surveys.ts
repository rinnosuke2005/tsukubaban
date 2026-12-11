import { supabase } from "@/lib/supabase/client";
import type {
  AnswerMethod,
  ContactType,
  MySurvey,
  Survey,
  SurveySummary,
} from "@/lib/types/survey";

type SurveySummaryRow = {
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

type SurveyRow = SurveySummaryRow & {
  contact_type: ContactType;
  contact_value: string;
  description: string;
  preferred_requirements: string[];
  created_at: string;
};

type MySurveyRow = Pick<
  SurveyRow,
  "id" | "title" | "answer_method" | "created_at"
>;

function toSurveySummary(row: SurveySummaryRow): SurveySummary {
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

function toSurvey(row: SurveyRow): Survey {
  return {
    ...toSurveySummary(row),
    contactType: row.contact_type,
    contactValue: row.contact_value,
    description: row.description ?? "",
    preferredRequirements: row.preferred_requirements ?? [],
    createdAt: row.created_at,
  };
}

export async function fetchSurveys(): Promise<SurveySummary[]> {
  const { data, error } = await supabase.rpc("get_surveys");

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as SurveySummaryRow[]).map(toSurveySummary);
}

export async function fetchSurvey(id: string): Promise<Survey | null> {
  const { data, error } = await supabase.rpc("get_survey", { p_id: id });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as SurveyRow[];
  return rows.length > 0 ? toSurvey(rows[0]) : null;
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
  }));
}

export async function createSurvey(
  survey: Pick<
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
  >,
): Promise<Survey> {
  const { data, error } = await supabase.rpc("create_survey", {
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
  });

  if (error) {
    throw new Error(error.message);
  }

  return toSurvey(data as SurveyRow);
}
