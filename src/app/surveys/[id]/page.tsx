"use client";

import { ExternalLink } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { BackLink } from "@/components/back-link";
import { BookmarkButton } from "@/components/bookmark-button";
import { Header } from "@/components/header";
import { useSurvey } from "@/hooks/use-survey";
import { formatDates, formatTimestamp } from "@/lib/date";
import {
  ANSWER_METHOD_LABELS,
  SURVEY_STATUS_LABELS,
  formatReward,
  type ContactType,
  type PublicSurvey,
} from "@/lib/types/survey";

const STATUS_NOTICES = {
  ended: "実施日はすべて過ぎています",
  stopped: "投稿者が受付を止めています",
} as const;

const actionButtonClass =
  "flex h-12 w-full items-center justify-center rounded-full bg-purple-500 px-5 text-base font-bold text-white hover:bg-purple-600 md:h-14";

function ContactAction({
  contactType,
  contactValue,
}: {
  contactType: ContactType;
  contactValue: string;
}) {
  const [isPhoneShown, setIsPhoneShown] = useState(false);

  switch (contactType) {
    case "url":
      return (
        <>
          <a
            href={contactValue}
            target="_blank"
            rel="noopener noreferrer"
            className={actionButtonClass}
          >
            回答画面にすすむ
          </a>
          {/* 投稿された URL は誰でも自由に登録できるため、押す前に行き先を確認できるよう全文を表示する */}
          <a
            href={contactValue}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground text-center text-sm font-medium break-all underline decoration-purple-300 underline-offset-4 hover:decoration-purple-500"
          >
            {contactValue}
            <ExternalLink
              className="ml-1 inline size-3.5 align-[-0.125em]"
              aria-hidden
            />
          </a>
        </>
      );
    case "email":
      return (
        <>
          <a href={`mailto:${contactValue}`} className={actionButtonClass}>
            メールで回答する
          </a>
          <div className="hidden text-xs md:block">
            <p className="text-muted-foreground">宛先</p>
            <p className="text-sm font-medium break-all">{contactValue}</p>
            <p className="text-muted-foreground mt-1">
              メールアプリが開きます。開かない場合は宛先をコピーしてください。
            </p>
          </div>
        </>
      );
    case "phone":
      return isPhoneShown ? (
        <>
          <a
            href={`tel:${contactValue}`}
            className="flex h-12 w-full items-center justify-center rounded-full bg-purple-50 px-5 text-xl font-bold text-purple-700 md:h-14"
          >
            {contactValue}
          </a>
          <p className="text-muted-foreground hidden text-xs md:block">
            スマートフォンではタップで発信できます。連絡可能な時間帯は概要を確認してください。
          </p>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setIsPhoneShown(true)}
            className={actionButtonClass}
          >
            電話番号を表示する
          </button>
          <p className="text-muted-foreground hidden text-xs md:block">
            番号はボタンを押すと表示されます。
          </p>
        </>
      );
  }
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 text-xl font-bold md:text-2xl">{children}</h2>;
}

function SurveyDetail({ id, survey }: { id: string; survey: PublicSurvey }) {
  const postedAt = survey.createdAt ? formatTimestamp(survey.createdAt) : null;
  const reward = formatReward(survey);
  // 連絡先は受付中の募集にだけ DB が返す。受付中でなければ回答の入り口を出さない
  const { status, contactType, contactValue } = survey;
  const canAnswer =
    status === "open" && contactType !== null && contactValue !== null;

  return (
    <div
      className={`mx-auto w-full max-w-5xl px-4 pt-2 sm:px-6 md:pb-16 ${canAnswer ? "pb-28" : "pb-16"}`}
    >
      <div className="flex items-start justify-between gap-4">
        <h1 className="min-w-0 text-2xl font-bold break-words md:text-3xl">
          {survey.title}
        </h1>
        <BookmarkButton id={id} title={survey.title} variant="labeled" />
      </div>
      {status !== "open" && (
        <p className="mt-4 w-fit rounded-md bg-gray-200 px-3 py-2 text-sm font-bold text-gray-700">
          {SURVEY_STATUS_LABELS[status]}（{STATUS_NOTICES[status]}）
        </p>
      )}
      {survey.answerMethod && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="rounded bg-gray-100 px-2.5 py-0.5 text-sm font-medium">
            {ANSWER_METHOD_LABELS[survey.answerMethod]}
          </span>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,1fr)_280px] md:gap-12">
        <main className="min-w-0">
          <dl className="flex flex-col gap-2 border-y border-gray-200 py-4">
            {[
              ["募集者", survey.recruiterName],
              ["所属", survey.affiliation],
              ...(reward ? [["謝礼", reward]] : []),
              ...(survey.availableDates.length > 0
                ? [["実施日", formatDates(survey.availableDates)]]
                : []),
              ...(postedAt ? [["投稿日", postedAt]] : []),
            ].map(([label, value]) => (
              <div
                key={label}
                className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-4"
              >
                <dt className="w-fit rounded bg-gray-100 px-2 text-[13px] font-medium">
                  {label}
                </dt>
                <dd className="break-words">{value}</dd>
              </div>
            ))}
          </dl>

          {[
            { label: "必須条件", requirements: survey.requirements },
            { label: "歓迎条件", requirements: survey.preferredRequirements },
          ].map(({ label, requirements }) => (
            <section key={label} className="mt-10">
              <SectionHeading>{label}</SectionHeading>
              {requirements.length > 0 ? (
                <ul className="border-t border-gray-200">
                  {requirements.map((requirement, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 border-b border-gray-200 py-2.5 break-words"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={3}
                        className="mt-1.5 size-3.5 shrink-0 text-purple-500"
                      >
                        <path d="m5 12 5 5 9-10" />
                      </svg>
                      <span className="min-w-0 whitespace-pre-wrap">
                        {requirement}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-foreground/50 text-sm">なし</p>
              )}
            </section>
          ))}

          {survey.description && (
            <section className="mt-10">
              <SectionHeading>アンケートの概要</SectionHeading>
              <p className="max-w-[65ch] break-words whitespace-pre-wrap">
                {survey.description}
              </p>
            </section>
          )}
        </main>

        {canAnswer && (
          <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-3 border-t border-gray-200 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:sticky md:inset-auto md:top-6 md:border-0 md:p-0">
            <ContactAction
              contactType={contactType}
              contactValue={contactValue}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function SurveyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { survey, isLoading, error } = useSurvey(id);

  return (
    <div className="text-foreground min-h-screen bg-white">
      <Header />

      <div className="mx-auto w-full max-w-5xl px-4 pt-2 sm:px-6">
        <BackLink />
      </div>

      {isLoading ? (
        <p className="text-muted-foreground px-4 py-6 text-sm sm:px-8">
          読み込み中...
        </p>
      ) : error ? (
        <p className="text-destructive px-4 py-6 text-sm sm:px-8">{error}</p>
      ) : !survey ? (
        <p className="text-muted-foreground px-4 py-6 text-sm sm:px-8">
          募集が見つかりませんでした
        </p>
      ) : (
        <SurveyDetail id={id} survey={survey} />
      )}
    </div>
  );
}
