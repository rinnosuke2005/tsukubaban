"use client";

import {
  ChevronRight,
  ClipboardPlus,
  Laptop,
  LogOut,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { GoogleIcon } from "@/components/google-icon";
import { Button } from "@/components/ui/button";
import { useMySurveys } from "@/hooks/use-my-surveys";
import { signInWithGoogle, type SessionUser } from "@/lib/api/auth";
import { formatTimestamp } from "@/lib/date";
import { ANSWER_METHOD_LABELS, type MySurvey } from "@/lib/types/survey";

function IconCircle({
  icon: Icon,
  className,
}: {
  icon: LucideIcon;
  className: string;
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-700 ${className}`}
    >
      <Icon className="size-1/2" aria-hidden />
    </span>
  );
}

function StateMessage({
  icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col items-center py-10 text-center">
      <IconCircle icon={icon} className="size-20" />
      <h1 className="mt-5 text-xl font-bold">{title}</h1>
      <p className="text-muted-foreground mt-1">{description}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function LoginPrompt() {
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    setError(null);
    try {
      await signInWithGoogle(`${window.location.origin}/my`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ログインに失敗しました");
    }
  }

  return (
    <StateMessage
      icon={UserRound}
      title="自分の募集を見る"
      description="投稿時の Google アカウントを使います"
    >
      {/* 配色は Google のブランドガイドライン（ライトテーマ）に合わせる */}
      <Button
        type="button"
        onClick={handleLogin}
        className="h-11 gap-2.5 border-[#747775] bg-white px-5 text-base text-[#1f1f1f] hover:bg-gray-50"
      >
        <GoogleIcon className="size-5" />
        Google でログイン
      </Button>
      {error && (
        <p role="alert" className="text-destructive mt-4 text-sm">
          {error}
        </p>
      )}
    </StateMessage>
  );
}

function Account({
  user,
  onLogout,
}: {
  user: SessionUser;
  onLogout: () => void;
}) {
  return (
    <section
      aria-label="アカウント"
      className="flex items-center gap-3 md:flex-col md:items-start"
    >
      <IconCircle icon={UserRound} className="size-12 md:size-22" />
      <p className="min-w-0 flex-1 text-sm font-semibold break-all md:flex-none">
        {user.email}
      </p>
      <Button
        type="button"
        variant="ghost"
        onClick={onLogout}
        className="md:bg-muted h-11 gap-2 px-3 md:h-9"
      >
        <LogOut aria-hidden />
        ログアウト
      </Button>
    </section>
  );
}

function SurveyList({ surveys }: { surveys: MySurvey[] }) {
  return (
    // Safari は list-style: none のリストをリストとして読み上げないため、role を明示する
    <ul role="list" className="divide-y divide-gray-200">
      {surveys.map((survey) => (
        <li key={survey.id}>
          <Link
            href={`/surveys/${survey.id}`}
            className="focus-visible:ring-ring/50 flex items-center gap-3 rounded-md py-3.5 transition-colors outline-none hover:bg-purple-50 focus-visible:ring-3"
          >
            <IconCircle
              icon={survey.answerMethod === "in_person" ? UsersRound : Laptop}
              className="size-11"
            />
            <span className="min-w-0 flex-1">
              <span className="block font-bold break-words">
                {survey.title}
              </span>
              <span className="text-muted-foreground mt-0.5 flex flex-wrap gap-x-3 text-sm">
                {survey.answerMethod && (
                  <span>{ANSWER_METHOD_LABELS[survey.answerMethod]}</span>
                )}
                <span>{formatTimestamp(survey.createdAt)}に投稿</span>
              </span>
            </span>
            <ChevronRight
              className="text-muted-foreground size-5 shrink-0"
              aria-hidden
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function MySurveys() {
  const { user, surveys, isLoading, error, logout } = useMySurveys();

  if (isLoading) {
    return <p className="text-muted-foreground mt-6">読み込み中...</p>;
  }

  const errorMessage = error && (
    <p role="alert" className="text-destructive my-4">
      {error}
    </p>
  );

  if (!user) {
    return (
      <>
        {errorMessage}
        <LoginPrompt />
      </>
    );
  }

  return (
    <div className="mt-4 grid gap-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-14">
      <Account user={user} onLogout={logout} />
      <div className="min-w-0">
        {surveys.length === 0 && !error ? (
          <StateMessage
            icon={ClipboardPlus}
            title="まだ募集はありません"
            description="募集を作成すると、ここで確認できます"
          >
            <Button
              asChild
              className="h-11 bg-purple-500 px-5 text-base text-white hover:bg-purple-600"
            >
              <Link href="/new">募集を作成する</Link>
            </Button>
          </StateMessage>
        ) : (
          <>
            <h1 className="mb-2 text-2xl font-bold">自分の募集</h1>
            {errorMessage}
            <SurveyList surveys={surveys} />
          </>
        )}
      </div>
    </div>
  );
}
