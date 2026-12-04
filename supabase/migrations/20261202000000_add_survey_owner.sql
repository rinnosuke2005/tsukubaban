-- 募集の停止・削除・編集で本人確認できるよう、投稿者（auth.users）を記録する。
-- 既存の募集は投稿者が分からないため null を許可する
alter table public.surveys
  add column if not exists user_id uuid references auth.users (id) on delete set null;

create index if not exists surveys_user_id_idx on public.surveys (user_id);

-- シグネチャは変えず、ログイン必須にして投稿者を user_id に記録する
create or replace function public.create_survey(
  p_title text,
  p_recruiter_name text,
  p_affiliation text,
  p_contact_type text,
  p_contact_value text,
  p_has_reward boolean,
  p_estimated_minutes integer default null,
  p_requirements text[] default '{}',
  p_description text default '',
  p_reward_detail text default '',
  p_preferred_requirements text[] default '{}',
  p_answer_method text default null,
  p_available_dates date[] default '{}'
)
returns public.surveys
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_survey public.surveys;
  v_requirements text[];
  v_preferred_requirements text[];
  v_available_dates date[];
  v_contact_value text := trim(p_contact_value);
  v_description text := trim(coalesce(p_description, ''));
  v_reward_detail text := trim(coalesce(p_reward_detail, ''));
  v_user_id uuid := auth.uid();
begin
  -- 実行権限から anon を外すのに加え、権限設定の誤りに備えて関数内でも未ログインを拒否する
  if v_user_id is null then
    raise exception 'login required';
  end if;
  if trim(p_title) = '' then
    raise exception 'title must not be empty';
  end if;
  if trim(p_recruiter_name) = '' then
    raise exception 'recruiter_name must not be empty';
  end if;
  if trim(p_affiliation) = '' then
    raise exception 'affiliation must not be empty';
  end if;
  if p_contact_type not in ('url', 'email', 'phone') then
    raise exception 'contact_type must be one of url, email, phone';
  end if;
  if v_contact_value = '' then
    raise exception 'contact_value must not be empty';
  end if;
  if p_contact_type = 'url' and v_contact_value !~* '^https?://' then
    raise exception 'contact_value must be an http(s) url';
  end if;
  if p_contact_type = 'email' and v_contact_value !~ '^[^@\s]+@[^@\s]+$' then
    raise exception 'contact_value must be an email address';
  end if;
  if char_length(v_description) > 1200 then
    raise exception 'description must be 1200 characters or less';
  end if;
  if p_has_reward is null then
    raise exception 'has_reward must not be null';
  end if;
  if p_estimated_minutes is not null and p_estimated_minutes not between 1 and 999 then
    raise exception 'estimated_minutes must be between 1 and 999';
  end if;
  if char_length(v_reward_detail) > 100 then
    raise exception 'reward_detail must be 100 characters or less';
  end if;
  if p_answer_method is not null and p_answer_method not in ('online', 'in_person') then
    raise exception 'answer_method must be one of online, in_person';
  end if;

  select coalesce(array_agg(trim(r)) filter (where trim(r) <> ''), '{}')
    into v_requirements
    from unnest(coalesce(p_requirements, '{}')) as r;

  select coalesce(array_agg(trim(r)) filter (where trim(r) <> ''), '{}')
    into v_preferred_requirements
    from unnest(coalesce(p_preferred_requirements, '{}')) as r;

  select coalesce(array_agg(distinct d order by d) filter (where d is not null), '{}')
    into v_available_dates
    from unnest(coalesce(p_available_dates, '{}')) as d;

  if cardinality(v_available_dates) > 100 then
    raise exception 'available_dates must be 100 dates or less';
  end if;
  -- 対面は日程が分からないと参加の判断ができないため、実施日を必須にする
  if p_answer_method = 'in_person' and cardinality(v_available_dates) = 0 then
    raise exception 'available_dates must not be empty for in_person';
  end if;

  insert into public.surveys (
    title, recruiter_name, affiliation, contact_type, contact_value,
    requirements, description, has_reward, reward_detail, estimated_minutes, preferred_requirements,
    answer_method, available_dates, user_id
  )
  values (
    p_title, p_recruiter_name, p_affiliation, p_contact_type, v_contact_value,
    v_requirements, v_description, p_has_reward,
    case when p_has_reward and v_reward_detail <> '' then v_reward_detail end,
    p_estimated_minutes, v_preferred_requirements,
    p_answer_method, v_available_dates, v_user_id
  )
  returning * into v_survey;

  return v_survey;
end;
$$;

-- 投稿はログインユーザーだけに許可する
revoke execute on function public.create_survey(text, text, text, text, text, boolean, integer, text[], text, text, text[], text, date[]) from anon, public;
grant execute on function public.create_survey(text, text, text, text, text, boolean, integer, text[], text, text, text[], text, date[]) to authenticated;
