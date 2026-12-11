"use client";

import {
  Ban,
  BookmarkX,
  ClipboardPlus,
  EllipsisVertical,
  Laptop,
  LogOut,
  Pause,
  Pencil,
  Play,
  Trash2,
  TriangleAlert,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { GoogleIcon } from "@/components/google-icon";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useMySurveys } from "@/hooks/use-my-surveys";
import { signInWithGoogle, type SessionUser } from "@/lib/api/auth";
import { formatTimestamp } from "@/lib/date";
import { SURVEY_STATUS_LABELS, type MySurvey } from "@/lib/types/survey";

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

export function StateMessage({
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

// 戻り先は Supabase に許可済みの /my に固定する（編集画面など、呼び出し元のページに依らない）
export function LoginPrompt({
  title = "自分の募集を見る",
}: {
  title?: string;
}) {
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
      title={title}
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

function SurveyActions({
  survey,
  disabled,
  onSetStopped,
  onRequestDelete,
}: {
  survey: MySurvey;
  disabled: boolean;
  onSetStopped: (id: string, stopped: boolean) => void;
  onRequestDelete: (survey: MySurvey) => void;
}) {
  const isStopped = survey.status === "stopped";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          disabled={disabled}
          aria-label={`「${survey.title}」の操作`}
          className="size-11 shrink-0"
        >
          <EllipsisVertical className="size-5" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link href={`/my/${survey.id}/edit`}>
            <Pencil aria-hidden />
            編集
          </Link>
        </DropdownMenuItem>
        {/* 実施日が過ぎた募集は終了済みのため、止める操作は出さない。再開したい場合は編集で実施日を直す */}
        {survey.status !== "ended" && (
          <DropdownMenuItem
            onSelect={() => onSetStopped(survey.id, !isStopped)}
          >
            {isStopped ? <Play aria-hidden /> : <Pause aria-hidden />}
            {isStopped ? "受付を再開" : "受付を停止"}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className="text-destructive data-[highlighted]:bg-destructive/10"
          onSelect={() => onRequestDelete(survey)}
        >
          <Trash2 aria-hidden />
          削除
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SurveyList({
  surveys,
  isMutating,
  onSetStopped,
  onRequestDelete,
}: {
  surveys: MySurvey[];
  isMutating: boolean;
  onSetStopped: (id: string, stopped: boolean) => void;
  onRequestDelete: (survey: MySurvey) => void;
}) {
  return (
    // Safari は list-style: none のリストをリストとして読み上げないため、role を明示する
    <ul role="list" className="divide-y divide-gray-200">
      {surveys.map((survey) => (
        <li key={survey.id} className="flex items-center gap-1">
          <Link
            href={`/surveys/${survey.id}`}
            className="focus-visible:ring-ring/50 flex min-w-0 flex-1 items-center gap-3 rounded-md py-3.5 transition-colors outline-none hover:bg-purple-50 focus-visible:ring-3"
          >
            <IconCircle
              icon={survey.answerMethod === "in_person" ? UsersRound : Laptop}
              className="size-11"
            />
            <span className="min-w-0 flex-1">
              <span className="block font-bold break-words">
                {survey.title}
              </span>
              <span className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                {survey.status !== "open" && (
                  <span className="rounded bg-gray-200 px-2 py-0.5 text-xs font-bold text-gray-700">
                    {SURVEY_STATUS_LABELS[survey.status]}
                  </span>
                )}
                <span>{formatTimestamp(survey.createdAt)}に投稿</span>
              </span>
            </span>
          </Link>
          <SurveyActions
            survey={survey}
            disabled={isMutating}
            onSetStopped={onSetStopped}
            onRequestDelete={onRequestDelete}
          />
        </li>
      ))}
    </ul>
  );
}

function DeleteDialog({
  survey,
  isDeleting,
  error,
  onClose,
  onConfirm,
}: {
  survey: MySurvey | null;
  isDeleting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (survey: MySurvey) => void;
}) {
  return (
    <Dialog
      open={survey !== null}
      onOpenChange={(open) => {
        if (!open && !isDeleting) onClose();
      }}
    >
      <DialogContent className="gap-3 p-4">
        <DialogHeader className="items-center gap-2 text-center">
          <span className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full">
            <TriangleAlert className="size-6" aria-hidden />
          </span>
          <DialogTitle>募集を削除しますか？</DialogTitle>
          <p className="text-muted-foreground max-w-full text-sm break-words">
            {survey?.title}
          </p>
        </DialogHeader>
        <ul className="flex flex-col gap-2 rounded-lg bg-gray-50 p-3 text-sm">
          <li className="flex items-center gap-2">
            <Ban className="text-destructive size-4 shrink-0" aria-hidden />
            元に戻せません
          </li>
          <li className="flex items-center gap-2">
            <BookmarkX
              className="text-destructive size-4 shrink-0"
              aria-hidden
            />
            保存した人の一覧からも消えます
          </li>
          <li className="text-muted-foreground flex items-center gap-2">
            <Pause className="size-4 shrink-0" aria-hidden />
            一時的に止めるだけなら「受付を停止」
          </li>
        </ul>
        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            disabled={isDeleting}
            onClick={onClose}
            className="h-10 px-4"
          >
            キャンセル
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={() => survey && onConfirm(survey)}
            className="h-10 px-4"
          >
            {isDeleting ? "削除中..." : "削除する"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function MySurveys() {
  const {
    user,
    surveys,
    isLoading,
    error,
    isMutating,
    logout,
    setStopped,
    remove,
  } = useMySurveys();
  const [deleteTarget, setDeleteTarget] = useState<MySurvey | null>(null);

  async function handleConfirmDelete(survey: MySurvey) {
    if (await remove(survey.id)) setDeleteTarget(null);
  }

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
            <SurveyList
              surveys={surveys}
              isMutating={isMutating}
              onSetStopped={(id, stopped) => void setStopped(id, stopped)}
              onRequestDelete={setDeleteTarget}
            />
          </>
        )}
      </div>
      <DeleteDialog
        survey={deleteTarget}
        isDeleting={isMutating}
        error={error}
        onClose={() => setDeleteTarget(null)}
        onConfirm={(survey) => void handleConfirmDelete(survey)}
      />
    </div>
  );
}
