"use client";

import { ClipboardX } from "lucide-react";
import Link from "next/link";
import { LoginPrompt, StateMessage } from "@/components/my-surveys";
import { SurveyForm } from "@/components/forms/survey-form";
import { Button } from "@/components/ui/button";
import { useMySurvey } from "@/hooks/use-my-survey";

// 編集できるのは、ログイン中の投稿者本人だけ。
// 他人の募集と存在しない募集は、DB が同じ 0 行を返すため、同じ画面にする
export function EditSurvey({ id }: { id: string }) {
  const { user, survey, isLoading, error } = useMySurvey(id);

  if (isLoading) {
    return <p className="text-muted-foreground mt-6">読み込み中...</p>;
  }

  if (error) {
    return (
      <p role="alert" className="text-destructive mt-6">
        {error}
      </p>
    );
  }

  if (!user) {
    return <LoginPrompt title="募集を編集する" />;
  }

  if (!survey) {
    return (
      <StateMessage
        icon={ClipboardX}
        title="募集が見つかりません"
        description="削除されたか、あなたの募集ではありません"
      >
        <Button
          asChild
          className="h-11 bg-purple-500 px-5 text-base text-white hover:bg-purple-600"
        >
          <Link href="/my">マイページに戻る</Link>
        </Button>
      </StateMessage>
    );
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <SurveyForm editing={{ id, survey }} />
    </div>
  );
}
