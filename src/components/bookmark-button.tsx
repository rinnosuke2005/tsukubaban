"use client";

import { Bookmark } from "lucide-react";
import { cn } from "cn";
import { useSavedSurveys } from "@/hooks/use-saved-surveys";

type BookmarkButtonProps = {
  id: string;
  title: string;
  // icon: アイコンだけ（カード用） / labeled: 文字付き（詳細ページ用）
  variant?: "icon" | "labeled";
  className?: string;
};

export function BookmarkButton({
  id,
  title,
  variant = "icon",
  className,
}: BookmarkButtonProps) {
  const { isSaved, toggle } = useSavedSurveys();
  const saved = isSaved(id);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={
        saved
          ? `${title}のブックマークを解除する`
          : `${title}をブックマークする`
      }
      onClick={() => toggle(id)}
      className={cn(
        // カード全体を覆うリンクの擬似要素より上に置き、クリックがリンクに吸われないようにする
        "focus-visible:ring-ring/50 relative z-10 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-3",
        variant === "icon"
          ? "size-11 hover:bg-purple-50"
          : "h-11 gap-1.5 border border-gray-200 px-4 text-sm font-medium hover:border-purple-300 hover:bg-purple-50",
        saved ? "text-purple-600" : "text-foreground/50 hover:text-purple-600",
        className,
      )}
    >
      <Bookmark className={cn("size-5", saved && "fill-current")} aria-hidden />
      {variant === "labeled" && (saved ? "保存済み" : "保存する")}
    </button>
  );
}
