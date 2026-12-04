"use client";

import { Bookmark } from "lucide-react";
import Link from "next/link";
import { useSavedSurveys } from "@/hooks/use-saved-surveys";

// 件数は localStorage に保存した数で、削除済みの募集も含む
export function SavedSurveysLink() {
  const { savedSurveys } = useSavedSurveys();
  const count = savedSurveys.length;

  return (
    <Link
      href="/saved"
      aria-label={count > 0 ? `保存一覧（${count}件）` : "保存一覧"}
      className="text-foreground/70 focus-visible:ring-ring/50 inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-base font-medium transition-colors outline-none hover:bg-purple-50 hover:text-purple-700 focus-visible:ring-3"
    >
      <Bookmark className="size-5" aria-hidden />
      保存一覧
      {count > 0 && (
        <span
          className="min-w-5 rounded-full bg-purple-500 px-1.5 text-center text-xs leading-5 font-bold text-white"
          aria-hidden
        >
          {count}
        </span>
      )}
    </Link>
  );
}
