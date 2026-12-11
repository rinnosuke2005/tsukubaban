import { ChevronLeft } from "lucide-react";
import Link from "next/link";

// 枠で囲むと目立ちすぎ、灰色の文字だけだと見落とされるため、
// 普段は濃いめの文字だけにして hover 時に背景を出す
export function BackLink() {
  return (
    <Link
      href="/"
      className="text-foreground/75 hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 my-1 -ml-2 inline-flex h-10 items-center gap-0.5 rounded-lg px-2 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:outline-none"
    >
      <ChevronLeft aria-hidden className="size-4" />
      一覧に戻る
    </Link>
  );
}
