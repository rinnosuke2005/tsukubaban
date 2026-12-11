"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { DateMultiPicker } from "@/components/date-multi-picker";
import { RequirementFields } from "@/components/forms/requirement-fields";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { hasSession, signInWithGoogle } from "@/lib/api/auth";
import { createSurvey, updateMySurvey } from "@/lib/api/surveys";
import { saveSurveyDraft, takeSurveyDraft } from "@/lib/survey-draft";
import {
  ANSWER_METHOD_LABELS,
  CONTACT_TYPE_LABELS,
  type AnswerMethod,
  type ContactType,
  type Survey,
} from "@/lib/types/survey";

const DESCRIPTION_MAX_LENGTH = 1200;
const REWARD_DETAIL_MAX_LENGTH = 100;
// DB の create_survey と同じ上限
const REWARD_AMOUNT_MAX = 10_000_000;
const AVAILABLE_DATES_MAX_COUNT = 100;

const CONTACT_TYPES: ContactType[] = ["url", "email", "phone"];

const ANSWER_METHODS: AnswerMethod[] = ["online", "in_person"];

const CONTACT_FIELD: Record<
  ContactType,
  {
    label: string;
    inputType: "url" | "email" | "tel";
    placeholder: string;
    notice?: string;
  }
> = {
  url: {
    label: "アンケートのURL",
    inputType: "url",
    placeholder: "https://...",
  },
  email: {
    label: "回答の送付先メールアドレス",
    inputType: "email",
    placeholder: "例）example@u.tsukuba.ac.jp",
    notice: "入力したアドレスは詳細ページで全員に公開されます",
  },
  phone: {
    label: "連絡先の電話番号",
    inputType: "tel",
    placeholder: "例）090-1234-5678",
    notice: "入力した番号は詳細ページで全員に公開されます。",
  },
};

const initialSurvey: Survey = {
  title: "",
  recruiterName: "",
  affiliation: "",
  contactType: "url",
  contactValue: "",
  description: "",
  requirements: [""],
  preferredRequirements: [""],
  hasReward: null,
  rewardDetail: "",
  rewardAmount: null,
  answerMethod: null,
  availableDates: [],
};

type SurveyErrors = Partial<Record<keyof Survey, string>>;

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+$/;

function isValidUrl(value: string) {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function validateContact(survey: Survey): string | undefined {
  const value = survey.contactValue.trim();
  const { label } = CONTACT_FIELD[survey.contactType];

  if (!value) return `${label}を入力してください`;
  if (survey.contactType === "url" && !isValidUrl(value)) {
    return "有効なURLの形式で入力してください";
  }
  if (survey.contactType === "email" && !EMAIL_PATTERN.test(value)) {
    return "有効なメールアドレスの形式で入力してください";
  }
}

function validateSurvey(survey: Survey): SurveyErrors {
  const errors: SurveyErrors = {};

  if (!survey.title.trim()) {
    errors.title = "アンケートのタイトルを入力してください";
  }
  if (!survey.recruiterName.trim()) {
    errors.recruiterName = "投稿者名を入力してください";
  }
  if (!survey.affiliation.trim()) {
    errors.affiliation = "所属を入力してください";
  }
  const contactError = validateContact(survey);
  if (contactError) {
    errors.contactValue = contactError;
  }
  if (survey.answerMethod === null) {
    errors.answerMethod = "回答方法を選択してください";
  }
  // 範囲でまとめて選ぶと上限を超えやすいため、DB に送る前に止める
  if (survey.availableDates.length > AVAILABLE_DATES_MAX_COUNT) {
    errors.availableDates = `実施日は${AVAILABLE_DATES_MAX_COUNT}日以内で選んでください`;
  }
  // 謝礼は任意。金額を入力した場合だけ、並び替えに使えるよう総額（円）の形式を確認する
  if (
    survey.rewardAmount !== null &&
    (!Number.isInteger(survey.rewardAmount) ||
      survey.rewardAmount < 1 ||
      survey.rewardAmount > REWARD_AMOUNT_MAX)
  ) {
    errors.rewardAmount = `謝礼の総額は1〜${REWARD_AMOUNT_MAX.toLocaleString("ja-JP")}円の整数で入力してください`;
  }

  return errors;
}

type SurveyFormProps = {
  // 指定すると、その募集の編集フォームになる。未指定は新規投稿
  editing?: { id: string; survey: Survey };
};

export function SurveyForm({ editing }: SurveyFormProps) {
  const router = useRouter();
  const isEditing = editing !== undefined;
  const [survey, setSurvey] = useState<Survey>(
    editing?.survey ?? initialSurvey,
  );
  const [contactDrafts, setContactDrafts] = useState<
    Record<ContactType, string>
  >({ url: "", email: "", phone: "" });
  const [errors, setErrors] = useState<SurveyErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // null はログイン状態の確認中。確認前に送信されると、ログイン済みでも OAuth に進んでしまう。
  // 編集は、ログイン済みの本人だけがフォームを開ける。セッション切れは保存時に DB が拒否する
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(
    isEditing ? true : null,
  );
  const [autoSubmitStatus, setAutoSubmitStatus] = useState<
    "submitting" | "failed" | null
  >(null);
  const contactField = CONTACT_FIELD[survey.contactType];

  function changeContactType(contactType: ContactType) {
    if (contactType === survey.contactType) return;
    setContactDrafts((prev) => ({
      ...prev,
      [survey.contactType]: survey.contactValue,
    }));
    setSurvey({
      ...survey,
      contactType,
      contactValue: contactDrafts[contactType],
    });
    setErrors((prev) => ({ ...prev, contactValue: undefined }));
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLoggedIn === null) return;
    setAutoSubmitStatus(null);
    await submitSurvey(survey, isLoggedIn);
  }

  // 投稿できたかを返す。ログインへ遷移する場合も、まだ投稿していないので false
  async function submitSurvey(
    input: Survey,
    loggedIn: boolean,
  ): Promise<boolean> {
    // 謝礼の有無は入力欄から決める。金額も内容も空なら「謝礼なし」
    const target: Survey = {
      ...input,
      hasReward:
        input.rewardAmount !== null || input.rewardDetail.trim() !== "",
    };
    const validationErrors = validateSurvey(target);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return false;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    // 投稿者を記録するため、投稿にはログインを必須にする
    if (!loggedIn) {
      try {
        saveSurveyDraft(target);
        await signInWithGoogle(`${window.location.origin}/new`);
      } catch (err) {
        setSubmitError(
          err instanceof Error ? err.message : "ログインに失敗しました",
        );
        setIsSubmitting(false);
      }
      // 成功時は Google へ遷移するので、送信中の表示を保ったままにする
      return false;
    }

    const trimmedRequirements = target.requirements
      .map((r) => r.trim())
      .filter((r) => r !== "");

    const payload = {
      ...target,
      contactValue: target.contactValue.trim(),
      description: target.description.trim(),
      rewardDetail: target.rewardDetail.trim(),
      requirements: trimmedRequirements,
      preferredRequirements: target.preferredRequirements
        .map((r) => r.trim())
        .filter((r) => r !== ""),
    };

    try {
      if (editing) {
        await updateMySurvey(editing.id, payload);
        router.push("/my");
        return true;
      }
      await createSurvey(payload);
      setSurvey(initialSurvey);
      setContactDrafts({ url: "", email: "", phone: "" });
      router.push("/");
      return true;
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : isEditing
            ? "募集の保存に失敗しました"
            : "アンケートの投稿に失敗しました",
      );
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  // ログイン前に送信を押した時点で投稿の意思は示されているため、戻ってきたら確認を挟まず投稿する
  const submitRestoredDraft = useEffectEvent(async (draft: Survey) => {
    setAutoSubmitStatus("submitting");
    const succeeded = await submitSurvey(draft, true);
    if (!succeeded) setAutoSubmitStatus("failed");
  });

  // ログイン状態を取得し、ログインから戻った場合は退避した入力を復元する
  useEffect(() => {
    if (isEditing) return;
    let ignore = false;

    hasSession()
      .then((loggedIn) => {
        if (ignore) return;
        setIsLoggedIn(loggedIn);
        const draft = takeSurveyDraft();
        if (!draft) return;
        setSurvey(draft);
        // ログイン画面でキャンセルした場合は未ログインのため、復元だけにとどめる
        if (loggedIn) void submitRestoredDraft(draft);
      })
      .catch((err: unknown) => {
        if (ignore) return;
        setSubmitError(
          err instanceof Error
            ? err.message
            : "ログイン状態の確認に失敗しました",
        );
      });

    return () => {
      ignore = true;
    };
  }, [isEditing]);

  // Google ログイン画面からブラウザバックすると、bfcache によって遷移直前の「送信中」のまま
  // ページが復元される。復元時は入力が画面に残っているため、送信中を解除して下書きは破棄する
  useEffect(() => {
    if (isEditing) return;
    function handlePageShow(e: PageTransitionEvent) {
      if (!e.persisted) return;
      setIsSubmitting(false);
      takeSurveyDraft();
    }

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [isEditing]);

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <form onSubmit={handleSubmit} noValidate>
        <FieldGroup>
          {/* ログインから戻った直後はページ先頭が表示されるため、状況をフォームの上に出す */}
          {autoSubmitStatus && (
            <p
              role="status"
              className="rounded-md bg-purple-50 px-3 py-2 text-sm text-purple-700"
            >
              {autoSubmitStatus === "submitting"
                ? "ログインしました。投稿しています..."
                : "ログインしましたが、投稿できませんでした。内容を確認して送信し直してください"}
            </p>
          )}
          <Field data-invalid={!!errors.title}>
            <FieldLabel htmlFor="survey-title">
              アンケートのタイトル<span className="text-destructive">*</span>
            </FieldLabel>
            <Input
              id="survey-title"
              type="text"
              placeholder="例）大学生の学習習慣に関するアンケート"
              value={survey.title}
              onChange={(e) => setSurvey({ ...survey, title: e.target.value })}
              aria-invalid={!!errors.title}
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field data-invalid={!!errors.recruiterName}>
              <FieldLabel htmlFor="survey-recruiter-name">
                投稿者名<span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="survey-recruiter-name"
                type="text"
                placeholder="例）筑波 太郎"
                value={survey.recruiterName}
                onChange={(e) =>
                  setSurvey({ ...survey, recruiterName: e.target.value })
                }
                aria-invalid={!!errors.recruiterName}
              />
            </Field>

            <Field data-invalid={!!errors.affiliation}>
              <FieldLabel htmlFor="survey-affiliation">
                所属<span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="survey-affiliation"
                type="text"
                placeholder="例）筑波大学 情報学群"
                value={survey.affiliation}
                onChange={(e) =>
                  setSurvey({ ...survey, affiliation: e.target.value })
                }
                aria-invalid={!!errors.affiliation}
              />
            </Field>
          </div>

          <Field data-invalid={!!errors.answerMethod}>
            <FieldLabel id="survey-answer-method-label">
              回答方法<span className="text-destructive">*</span>
            </FieldLabel>
            <div
              role="group"
              aria-labelledby="survey-answer-method-label"
              className="border-input grid grid-cols-2 overflow-hidden rounded-lg border"
            >
              {ANSWER_METHODS.map((method) => (
                <button
                  key={method}
                  type="button"
                  aria-pressed={survey.answerMethod === method}
                  onClick={() => {
                    setSurvey({ ...survey, answerMethod: method });
                    setErrors((prev) => ({
                      ...prev,
                      answerMethod: undefined,
                      availableDates: undefined,
                    }));
                  }}
                  className="text-muted-foreground border-input py-2 text-sm not-first:border-l aria-pressed:bg-purple-50 aria-pressed:font-bold aria-pressed:text-purple-700"
                >
                  {ANSWER_METHOD_LABELS[method]}
                </button>
              ))}
            </div>
            <FieldDescription>
              Webフォーム・メール・電話はオンライン、会って実施するものは対面を選んでください
            </FieldDescription>
            <FieldError>{errors.answerMethod}</FieldError>
          </Field>

          <Field data-invalid={!!errors.availableDates}>
            <FieldLabel id="survey-available-dates-label">実施日</FieldLabel>
            <FieldDescription>
              参加できる日をタップして選んでください。日程が決まっていない場合や、いつでも回答できる場合は空のままで構いません
            </FieldDescription>
            <DateMultiPicker
              labelledBy="survey-available-dates-label"
              value={survey.availableDates}
              onChange={(availableDates) => {
                setSurvey({ ...survey, availableDates });
                setErrors((prev) => ({ ...prev, availableDates: undefined }));
              }}
            />
            <FieldError>{errors.availableDates}</FieldError>
          </Field>

          <Field data-invalid={!!errors.contactValue}>
            <FieldLabel id="survey-contact-type-label">
              回答先・連絡先<span className="text-destructive">*</span>
            </FieldLabel>
            <div
              role="group"
              aria-labelledby="survey-contact-type-label"
              className="border-input grid grid-cols-3 overflow-hidden rounded-lg border"
            >
              {CONTACT_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={survey.contactType === type}
                  onClick={() => changeContactType(type)}
                  className="text-muted-foreground border-input py-2 text-sm not-first:border-l aria-pressed:bg-purple-50 aria-pressed:font-bold aria-pressed:text-purple-700"
                >
                  {CONTACT_TYPE_LABELS[type]}
                </button>
              ))}
            </div>
            <Input
              id="survey-contact-value"
              type={contactField.inputType}
              aria-label={contactField.label}
              placeholder={contactField.placeholder}
              value={survey.contactValue}
              onChange={(e) =>
                setSurvey({ ...survey, contactValue: e.target.value })
              }
              aria-invalid={!!errors.contactValue}
            />
            <FieldError>{errors.contactValue}</FieldError>
            {contactField.notice && (
              <FieldDescription>{contactField.notice}</FieldDescription>
            )}
          </Field>

          <Field data-invalid={!!errors.rewardAmount}>
            <FieldLabel htmlFor="survey-reward-amount">謝礼</FieldLabel>
            <div className="flex items-center gap-2">
              <Input
                id="survey-reward-amount"
                type="number"
                inputMode="numeric"
                min={1}
                max={REWARD_AMOUNT_MAX}
                step={1}
                aria-label="謝礼の総額（円）"
                placeholder="総額（例：500）"
                value={survey.rewardAmount ?? ""}
                onChange={(e) => {
                  setSurvey({
                    ...survey,
                    rewardAmount:
                      e.target.value === "" ? null : Number(e.target.value),
                  });
                  setErrors((prev) => ({ ...prev, rewardAmount: undefined }));
                }}
                aria-invalid={!!errors.rewardAmount}
              />
              <span className="shrink-0 text-sm">円</span>
            </div>
            <FieldError>{errors.rewardAmount}</FieldError>
            <Input
              id="survey-reward-detail"
              type="text"
              aria-label="謝礼の内容"
              maxLength={REWARD_DETAIL_MAX_LENGTH}
              placeholder="謝礼の内容（例：図書カード）"
              value={survey.rewardDetail}
              onChange={(e) =>
                setSurvey({ ...survey, rewardDetail: e.target.value })
              }
            />
            <FieldDescription>
              時給ではなく、1回の参加で受け取れる総額を入力してください。どちらも空欄の場合は「謝礼なし」として投稿されます
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="survey-description">
              アンケートの概要
            </FieldLabel>
            <Textarea
              id="survey-description"
              className="field-sizing-content"
              maxLength={DESCRIPTION_MAX_LENGTH}
              placeholder={
                "例）卒業論文の調査として、学習習慣と睡眠時間の関係を調べています。"
              }
              value={survey.description}
              onChange={(e) =>
                setSurvey({ ...survey, description: e.target.value })
              }
            />
            <FieldDescription className="text-right tabular-nums">
              {survey.description.length} / {DESCRIPTION_MAX_LENGTH}
            </FieldDescription>
          </Field>

          <RequirementFields
            id="survey-requirements"
            label="必須条件"
            description="参加に必要な条件です。一覧には先頭3件を表示し、残りはポップアップで確認できます。左のハンドルをドラッグすると並び替えできます。条件がなければ空欄にしてください。"
            placeholder="例）大学生であること"
            values={survey.requirements}
            onChange={(requirements) => setSurvey({ ...survey, requirements })}
          />
          <RequirementFields
            id="survey-preferred-requirements"
            label="歓迎条件"
            description="満たしていなくても参加できる条件です。条件がなければ空欄にしてください。"
            placeholder="例）留学経験がある方歓迎"
            values={survey.preferredRequirements}
            onChange={(preferredRequirements) =>
              setSurvey({ ...survey, preferredRequirements })
            }
          />

          {submitError && (
            <p className="text-destructive text-sm">{submitError}</p>
          )}

          <Field>
            <Button
              type="submit"
              disabled={isSubmitting || isLoggedIn === null}
              className="w-full bg-purple-500 px-5 text-base text-white hover:bg-purple-600"
            >
              {isSubmitting
                ? isEditing
                  ? "保存中..."
                  : "送信中..."
                : isEditing
                  ? "保存"
                  : "送信"}
            </Button>
            {isLoggedIn === false && (
              <p className="text-muted-foreground text-center text-xs">
                送信するには Google アカウントでのログインが必要です
              </p>
            )}
          </Field>
        </FieldGroup>
      </form>
    </div>
  );
}
