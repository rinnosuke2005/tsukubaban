-- 自分の募集ページ用に、ログイン中のユーザーが投稿した募集だけを返す。
-- 投稿者が記録されていない（user_id が null の）募集は誰にも返さない
create function public.get_my_surveys()
returns table (
  id uuid,
  title text,
  answer_method text,
  created_at timestamptz
)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select s.id, s.title, s.answer_method, s.created_at
  from public.surveys as s
  where s.user_id = auth.uid()
  order by s.created_at desc;
$$;

revoke execute on function public.get_my_surveys() from anon, public;
grant execute on function public.get_my_surveys() to authenticated;
