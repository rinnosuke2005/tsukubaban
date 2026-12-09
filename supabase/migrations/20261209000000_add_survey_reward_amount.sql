-- 謝礼の金額（総額・円）を追加し、金額で並び替えられるようにする。
-- 時給などの形式は受け付けず、総額に統一して入力させる。
-- 既存行は NULL のまま「金額未設定」として扱う（reward_detail の自由記述は数値化しない）。
-- アプリのデプロイと並行して適用されるため、新しい列・引数は NULL 許可・デフォルト付きにし、
-- 旧コードからの呼び出しも失敗しないようにする
alter table public.surveys
  add column if not exists reward_amount integer
    check (reward_amount between 0 and 10000000);

-- 引数を追加するためシグネチャが変わる。旧シグネチャを削除して作り直す
drop function if exists public.create_survey(text, text, text, text, text, boolean, integer, text[], text, text, text[], text, date[]);

create function public.create_survey(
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
  p_available_dates date[] default '{}',
  p_reward_amount integer default null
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
  if p_reward_amount is not null and p_reward_amount not between 0 and 10000000 then
    raise exception 'reward_amount must be between 0 and 10000000';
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
    answer_method, available_dates, user_id, reward_amount
  )
  values (
    p_title, p_recruiter_name, p_affiliation, p_contact_type, v_contact_value,
    v_requirements, v_description, p_has_reward,
    case when p_has_reward and v_reward_detail <> '' then v_reward_detail end,
    p_estimated_minutes, v_preferred_requirements,
    p_answer_method, v_available_dates, v_user_id,
    -- 謝礼なしの募集には金額を残さない
    case when p_has_reward then p_reward_amount end
  )
  returning * into v_survey;

  return v_survey;
end;
$$;

-- 投稿はログインユーザーだけに許可する
revoke execute on function public.create_survey(text, text, text, text, text, boolean, integer, text[], text, text, text[], text, date[], integer) from anon, public;
grant execute on function public.create_survey(text, text, text, text, text, boolean, integer, text[], text, text, text[], text, date[], integer) to authenticated;

-- 一覧・詳細に謝礼の金額を追加する。戻り値の型は変えられないため作り直す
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
  available_dates date[],
  reward_amount integer
)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select
    s.id, s.title, s.recruiter_name, s.affiliation, s.requirements,
    s.has_reward, s.reward_detail, s.answer_method, s.available_dates,
    s.reward_amount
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
  created_at timestamptz,
  reward_amount integer
)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select
    s.id, s.title, s.recruiter_name, s.affiliation, s.requirements,
    s.has_reward, s.reward_detail, s.answer_method, s.available_dates,
    s.contact_type, s.contact_value, s.description, s.preferred_requirements, s.created_at,
    s.reward_amount
  from public.surveys as s
  where s.id = p_id;
$$;

grant execute on function public.get_surveys() to anon, authenticated;
grant execute on function public.get_survey(uuid) to anon, authenticated;
