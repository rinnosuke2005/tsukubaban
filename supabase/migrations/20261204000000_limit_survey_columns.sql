-- setof public.surveys では全列が公開され、投稿者の user_id や、一覧では使わない連絡先まで
-- 未ログインで一括取得できてしまう。画面で使う列だけを明示して返す。
-- 戻り値の型は create or replace では変えられないため、作り直す
drop function public.get_surveys();

create function public.get_surveys()
returns table (
  id uuid,
  title text,
  recruiter_name text,
  affiliation text,
  requirements text[],
  has_reward boolean,
  reward_detail text,
  answer_method text,
  available_dates date[]
)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select
    s.id, s.title, s.recruiter_name, s.affiliation, s.requirements,
    s.has_reward, s.reward_detail, s.answer_method, s.available_dates
  from public.surveys as s
  order by s.created_at desc;
$$;

drop function public.get_survey(uuid);

create function public.get_survey(p_id uuid)
returns table (
  id uuid,
  title text,
  recruiter_name text,
  affiliation text,
  requirements text[],
  has_reward boolean,
  reward_detail text,
  answer_method text,
  available_dates date[],
  contact_type text,
  contact_value text,
  description text,
  preferred_requirements text[],
  created_at timestamptz
)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select
    s.id, s.title, s.recruiter_name, s.affiliation, s.requirements,
    s.has_reward, s.reward_detail, s.answer_method, s.available_dates,
    s.contact_type, s.contact_value, s.description, s.preferred_requirements, s.created_at
  from public.surveys as s
  where s.id = p_id;
$$;

grant execute on function public.get_surveys() to anon, authenticated;
grant execute on function public.get_survey(uuid) to anon, authenticated;
