-- マイページから募集を編集・停止・削除できるようにする。
-- 募集の状態（open / ended / stopped）は DB で 1 か所だけ判定し、取得 RPC が返す。
--   stopped: 投稿者が受付を止めている（stopped_at が入っている）
--   ended  : 実施日がすべて過ぎている。状態は保存せず、取得のたびに実施日から導く
--   open   : 上記以外
-- ended / stopped の募集は、get_survey が連絡先を返さない（表示を消すだけでは RPC から読めてしまうため）。
-- アプリのデプロイと並行して適用されるため、列は NULL 許可で追加するだけにし、
-- 取得 RPC は既存の列を残したまま末尾に status を足す
alter table public.surveys
  add column if not exists stopped_at timestamptz;

comment on column public.surveys.stopped_at is '投稿者が受付を停止した時刻。NULL は停止していない。';

-- 状態の判定。実施日の「今日」は閲覧者の端末ではなく日本時間で数える
create function public.survey_status(p_available_dates date[], p_stopped_at timestamptz)
returns text
language sql
stable
set search_path = public, pg_temp
as $$
  select case
    when p_stopped_at is not null then 'stopped'
    when cardinality(p_available_dates) > 0
      and (select max(d) from unnest(p_available_dates) as d)
        < (now() at time zone 'Asia/Tokyo')::date then 'ended'
    else 'open'
  end;
$$;

-- security definer の関数の中からだけ呼ぶ。外部から直接呼ばせない
revoke execute on function public.survey_status(date[], timestamptz) from public, anon, authenticated;

-- 取得 RPC に status を追加する。戻り値の型は変えられないため作り直す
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
  reward_amount integer,
  status text
)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select
    s.id, s.title, s.recruiter_name, s.affiliation, s.requirements,
    s.has_reward, s.reward_detail, s.answer_method, s.available_dates,
    s.reward_amount,
    public.survey_status(s.available_dates, s.stopped_at)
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
  reward_amount integer,
  status text
)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select
    s.id, s.title, s.recruiter_name, s.affiliation, s.requirements,
    s.has_reward, s.reward_detail, s.answer_method, s.available_dates,
    case when st.status = 'open' then s.contact_type end,
    case when st.status = 'open' then s.contact_value end,
    s.description, s.preferred_requirements, s.created_at,
    s.reward_amount,
    st.status
  from public.surveys as s
  cross join lateral (
    select public.survey_status(s.available_dates, s.stopped_at) as status
  ) as st
  where s.id = p_id;
$$;

drop function public.get_my_surveys();

create function public.get_my_surveys()
returns table (
  id uuid,
  title text,
  answer_method text,
  created_at timestamptz,
  status text
)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select
    s.id, s.title, s.answer_method, s.created_at,
    public.survey_status(s.available_dates, s.stopped_at)
  from public.surveys as s
  where s.user_id = auth.uid()
  order by s.created_at desc;
$$;

grant execute on function public.get_surveys() to anon, authenticated;
grant execute on function public.get_survey(uuid) to anon, authenticated;
revoke execute on function public.get_my_surveys() from anon, public;
grant execute on function public.get_my_surveys() to authenticated;

-- 編集画面の初期値用。連絡先を含む全項目を、投稿者本人にだけ返す。
-- 他人の募集・存在しない募集は 0 行にして、ID の存在を推測させない
create function public.get_my_survey(p_id uuid)
returns table (
  id uuid,
  title text,
  recruiter_name text,
  affiliation text,
  contact_type text,
  contact_value text,
  description text,
  requirements text[],
  preferred_requirements text[],
  has_reward boolean,
  reward_detail text,
  reward_amount integer,
  answer_method text,
  available_dates date[],
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
stable
as $$
begin
  -- 実行権限から anon を外すのに加え、権限設定の誤りに備えて関数内でも未ログインを拒否する
  if auth.uid() is null then
    raise exception 'login required';
  end if;

  return query
  select
    s.id, s.title, s.recruiter_name, s.affiliation, s.contact_type, s.contact_value,
    s.description, s.requirements, s.preferred_requirements,
    s.has_reward, s.reward_detail, s.reward_amount,
    s.answer_method, s.available_dates, s.created_at
  from public.surveys as s
  where s.id = p_id and s.user_id = auth.uid();
end;
$$;

revoke execute on function public.get_my_survey(uuid) from anon, public;
grant execute on function public.get_my_survey(uuid) to authenticated;

-- create_survey と同じ入力検証。update_my_survey から呼ぶ。
-- create_survey 側は動作しているため、今回は触らずにこの関数へ切り出した分だけを共有する
create function public.validate_survey_input(
  p_title text,
  p_recruiter_name text,
  p_affiliation text,
  p_contact_type text,
  p_contact_value text,
  p_has_reward boolean,
  p_description text,
  p_reward_detail text,
  p_answer_method text,
  p_reward_amount integer,
  p_available_dates date[]
)
returns void
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_contact_value text := trim(coalesce(p_contact_value, ''));
begin
  if trim(coalesce(p_title, '')) = '' then
    raise exception 'title must not be empty';
  end if;
  if trim(coalesce(p_recruiter_name, '')) = '' then
    raise exception 'recruiter_name must not be empty';
  end if;
  if trim(coalesce(p_affiliation, '')) = '' then
    raise exception 'affiliation must not be empty';
  end if;
  if p_contact_type is null or p_contact_type not in ('url', 'email', 'phone') then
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
  if char_length(trim(coalesce(p_description, ''))) > 1200 then
    raise exception 'description must be 1200 characters or less';
  end if;
  if p_has_reward is null then
    raise exception 'has_reward must not be null';
  end if;
  if char_length(trim(coalesce(p_reward_detail, ''))) > 100 then
    raise exception 'reward_detail must be 100 characters or less';
  end if;
  if p_answer_method is not null and p_answer_method not in ('online', 'in_person') then
    raise exception 'answer_method must be one of online, in_person';
  end if;
  if p_reward_amount is not null and p_reward_amount not between 0 and 10000000 then
    raise exception 'reward_amount must be between 0 and 10000000';
  end if;
  if (select count(distinct d) from unnest(coalesce(p_available_dates, '{}')) as d) > 100 then
    raise exception 'available_dates must be 100 dates or less';
  end if;
end;
$$;

revoke execute on function public.validate_survey_input(text, text, text, text, text, boolean, text, text, text, integer, date[]) from public, anon, authenticated;

-- 募集の編集。user_id と created_at は変えない。
-- 他人の募集と存在しない募集は同じエラーにして、ID の存在を推測させない
create function public.update_my_survey(
  p_id uuid,
  p_title text,
  p_recruiter_name text,
  p_affiliation text,
  p_contact_type text,
  p_contact_value text,
  p_has_reward boolean,
  p_requirements text[] default '{}',
  p_description text default '',
  p_reward_detail text default '',
  p_preferred_requirements text[] default '{}',
  p_answer_method text default null,
  p_available_dates date[] default '{}',
  p_reward_amount integer default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_requirements text[];
  v_preferred_requirements text[];
  v_available_dates date[];
  v_reward_detail text := trim(coalesce(p_reward_detail, ''));
begin
  if auth.uid() is null then
    raise exception 'login required';
  end if;

  perform public.validate_survey_input(
    p_title, p_recruiter_name, p_affiliation, p_contact_type, p_contact_value,
    p_has_reward, p_description, p_reward_detail, p_answer_method,
    p_reward_amount, p_available_dates
  );

  select coalesce(array_agg(trim(r)) filter (where trim(r) <> ''), '{}')
    into v_requirements
    from unnest(coalesce(p_requirements, '{}')) as r;

  select coalesce(array_agg(trim(r)) filter (where trim(r) <> ''), '{}')
    into v_preferred_requirements
    from unnest(coalesce(p_preferred_requirements, '{}')) as r;

  select coalesce(array_agg(distinct d order by d) filter (where d is not null), '{}')
    into v_available_dates
    from unnest(coalesce(p_available_dates, '{}')) as d;

  update public.surveys
  set
    title = p_title,
    recruiter_name = p_recruiter_name,
    affiliation = p_affiliation,
    contact_type = p_contact_type,
    contact_value = trim(p_contact_value),
    requirements = v_requirements,
    preferred_requirements = v_preferred_requirements,
    description = trim(coalesce(p_description, '')),
    has_reward = p_has_reward,
    reward_detail = case when p_has_reward and v_reward_detail <> '' then v_reward_detail end,
    -- 謝礼なしの募集には金額を残さない
    reward_amount = case when p_has_reward then p_reward_amount end,
    answer_method = p_answer_method,
    available_dates = v_available_dates
  where id = p_id and user_id = auth.uid();

  if not found then
    raise exception 'survey not found';
  end if;
end;
$$;

-- 停止と再開。再開は stopped_at を NULL に戻す。停止中にもう一度停止しても時刻は変えない
create function public.set_my_survey_stopped(p_id uuid, p_stopped boolean)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'login required';
  end if;
  if p_stopped is null then
    raise exception 'stopped must not be null';
  end if;

  update public.surveys
  set stopped_at = case when p_stopped then coalesce(stopped_at, now()) end
  where id = p_id and user_id = auth.uid();

  if not found then
    raise exception 'survey not found';
  end if;
end;
$$;

-- 削除は取り消せない。保存（ブックマーク）している人の一覧からも消える
create function public.delete_my_survey(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'login required';
  end if;

  delete from public.surveys
  where id = p_id and user_id = auth.uid();

  if not found then
    raise exception 'survey not found';
  end if;
end;
$$;

-- 編集・停止・削除はログインユーザーだけに許可する
revoke execute on function public.update_my_survey(uuid, text, text, text, text, text, boolean, text[], text, text, text[], text, date[], integer) from anon, public;
grant execute on function public.update_my_survey(uuid, text, text, text, text, text, boolean, text[], text, text, text[], text, date[], integer) to authenticated;

revoke execute on function public.set_my_survey_stopped(uuid, boolean) from anon, public;
grant execute on function public.set_my_survey_stopped(uuid, boolean) to authenticated;

revoke execute on function public.delete_my_survey(uuid) from anon, public;
grant execute on function public.delete_my_survey(uuid) to authenticated;
