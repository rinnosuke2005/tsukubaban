import { supabase } from "@/lib/supabase/client";

export type SessionUser = { email: string };

// 投稿や取得の可否は DB 側の auth.uid() で判定するため、画面の分岐には getSession で足りる
export async function fetchSessionUser(): Promise<SessionUser | null> {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new Error(error.message);
  }

  return data.session ? { email: data.session.user.email ?? "" } : null;
}

export async function hasSession(): Promise<boolean> {
  return (await fetchSessionUser()) !== null;
}

export async function signInWithGoogle(redirectTo: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });

  if (error) {
    throw new Error(error.message);
  }
}

// 既定の global では他の端末もログアウトされるため、このブラウザだけに限る
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: "local" });

  if (error) {
    throw new Error(error.message);
  }
}

// 登録時と、ログイン・ログアウトのたびに呼ばれる。戻り値は購読の解除
export function subscribeSessionUser(
  onChange: (user: SessionUser | null) => void,
): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    onChange(session ? { email: session.user.email ?? "" } : null);
  });

  return () => data.subscription.unsubscribe();
}
