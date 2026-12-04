"use client";

import { LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSessionUser } from "@/hooks/use-session-user";
import { signInWithGoogle, signOut } from "@/lib/api/auth";

type AccountMenuProps = {
  showLogin: boolean;
};

// ログイン済みは紫、未ログインは灰色の丸にして、状態を見分けられるようにする。
// 文字は出さないため、名前は aria-label で付ける
const faceButtonClass =
  "group focus-visible:ring-ring/50 flex size-10 shrink-0 items-center justify-center rounded-full ring-1 transition-colors outline-none focus-visible:ring-3";
const loggedInFaceClass =
  "bg-purple-100 text-purple-700 ring-purple-300 hover:bg-purple-200 data-[state=open]:bg-purple-200";
const loggedOutFaceClass =
  "bg-white text-gray-600 ring-gray-300 hover:bg-gray-100";

export function AccountMenu({ showLogin }: AccountMenuProps) {
  const user = useSessionUser();
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    setError(null);
    try {
      // 戻り先は Supabase に許可済みの /my に固定する
      await signInWithGoogle(`${window.location.origin}/my`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ログインに失敗しました");
    }
  }

  async function handleLogout() {
    setError(null);
    try {
      await signOut();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ログアウトに失敗しました");
    }
  }

  // 確認が終わるまで「ログイン」を出すと、ログイン済みの人に一瞬見えてしまう
  if (user === undefined) return <span className="size-10" aria-hidden />;

  if (user === null) {
    if (!showLogin) return null;
    return (
      <div className="relative">
        <button
          type="button"
          aria-label="ログイン"
          title="ログイン"
          onClick={handleLogin}
          className={`${faceButtonClass} ${loggedOutFaceClass}`}
        >
          <UserRound className="size-5" aria-hidden />
        </button>
        {error && (
          <p
            role="alert"
            className="text-destructive absolute top-full right-0 z-10 mt-2 w-max max-w-64 rounded-md border bg-white px-3 py-2 text-xs shadow-sm"
          >
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="アカウントメニュー"
          title="アカウント"
          className={`${faceButtonClass} ${loggedInFaceClass}`}
        >
          <UserRound className="size-5" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="font-normal">
          <span className="text-muted-foreground block text-xs">
            ログイン中
          </span>
          <span className="block text-sm font-semibold break-all">
            {user.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/my">
            <UserRound aria-hidden />
            マイページ
          </Link>
        </DropdownMenuItem>
        {/* 失敗を表示できるよう、成功してログイン状態が変わるまでメニューを閉じない */}
        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault();
            void handleLogout();
          }}
        >
          <LogOut aria-hidden />
          ログアウト
        </DropdownMenuItem>
        {error && (
          <p role="alert" className="text-destructive px-3 py-2 text-xs">
            {error}
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
