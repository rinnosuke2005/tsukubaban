import { supabase } from "@/lib/supabase/client";

// 投稿可否は create_survey の auth.uid() で判定するため、画面の分岐には getSession で足りる
export async function hasSession(): Promise<boolean> {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new Error(error.message);
  }

  return data.session !== null;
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
