-- Migration: the self-improving merch quiz at /quiz
--
-- A five-step quiz qualifies merch leads: four multiple-choice questions, then an email. Hot
-- leads (100+ pieces, needed within four months) are offered a call; everyone else gets the
-- spec sheets. Every finished quiz lands in quotes like any other enquiry.
--
-- Each step's copy lives in quiz_variants so it can be A/B tested. Once a day the
-- quiz-optimizer edge function (pg_cron, see docs/quiz.md) settles the running experiment,
-- shipping the winner to all traffic, then finds the step that loses the most visitors and
-- tests a rewrite of it. Rewrites are written by an AI model and wait for staff approval in
-- /admin/quiz unless auto-approve is switched on. Only one step is tested at a time.
--
-- Visitors never touch the tables: they go through quiz_start, quiz_track and quiz_finish,
-- which check every step happens in order and every answer is one the step allows.
--
-- Needs 006 (quote contact fields) and 007 (is_staff, touch_updated_at). Safe to re-run.

-- ---------------------------------------------------------------------------------------
-- Settings and skeleton
-- ---------------------------------------------------------------------------------------

create table if not exists public.quiz_settings (
  quiz text primary key,
  -- Rewrites from the optimizer go straight into testing instead of waiting for approval.
  auto_approve boolean not null default false,
  -- Stops the optimizer opening new experiments; the running one still settles.
  paused boolean not null default false,
  min_per_arm integer not null default 100 check (min_per_arm between 20 and 100000),
  confidence numeric not null default 0.95 check (confidence > 0.5 and confidence < 1),
  max_days integer not null default 28 check (max_days between 1 and 365),
  -- A step is only worth testing once at least this share of its visitors leave there.
  min_dropoff numeric not null default 0.10 check (min_dropoff >= 0 and min_dropoff < 1),
  min_step_views integer not null default 50 check (min_step_views >= 1),
  model text not null default 'anthropic/claude-sonnet-5.5' check (char_length(model) <= 100),
  updated_at timestamptz not null default now()
);

-- Mirrors STEPS in supabase/functions/_shared/quiz/definition.js. The answer values are fixed:
-- quiz_finish branches on them, so no version of a question may add, drop or rename one.
create table if not exists public.quiz_steps (
  quiz text not null references public.quiz_settings(quiz) on delete cascade,
  step smallint not null check (step between 1 and 20),
  key text not null,
  kind text not null check (kind in ('choice', 'email')),
  answer_values text[] not null default '{}',
  primary key (quiz, step)
);

-- ---------------------------------------------------------------------------------------
-- Versions of each step's copy
-- ---------------------------------------------------------------------------------------

create table if not exists public.quiz_variants (
  id uuid primary key default gen_random_uuid(),
  quiz text not null,
  step smallint not null,
  -- { question, hint, layout: 'list' | 'grid', options: [{ value, label }] }
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  -- pending: written by the optimizer, waiting for staff. ready: approved, queued for a test.
  -- challenger: in the running test. live: shown to everyone not in a test.
  -- retired: lost a test or was replaced. rejected: turned down by staff.
  status text not null check (status in ('pending', 'ready', 'challenger', 'live', 'retired', 'rejected')),
  origin text not null check (origin in ('seed', 'ai', 'staff')),
  rationale text not null default '' check (char_length(rationale) <= 1000),
  parent_id uuid references public.quiz_variants(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (quiz, step) references public.quiz_steps(quiz, step) on delete cascade
);

create unique index if not exists quiz_variants_one_live on public.quiz_variants (quiz, step) where status = 'live';
create unique index if not exists quiz_variants_one_challenger on public.quiz_variants (quiz, step) where status = 'challenger';
create index if not exists quiz_variants_step on public.quiz_variants (quiz, step, created_at desc);

create or replace function public.quiz_check_variant()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  def public.quiz_steps;
  given text[];
begin
  select * into def from public.quiz_steps where quiz = new.quiz and step = new.step;
  if jsonb_typeof(new.content -> 'question') is distinct from 'string'
     or char_length(new.content ->> 'question') not between 1 and 110 then
    raise exception 'quiz variant needs a question of 1 to 110 characters';
  end if;
  if coalesce(new.content ->> 'layout', '') not in ('list', 'grid') then
    raise exception 'quiz variant layout must be list or grid';
  end if;
  select coalesce(array_agg(o ->> 'value' order by o ->> 'value'), '{}')
    into given
    from jsonb_array_elements(coalesce(new.content -> 'options', '[]'::jsonb)) o;
  if given is distinct from (select coalesce(array_agg(v order by v), '{}') from unnest(def.answer_values) v) then
    raise exception 'quiz variant answers must be exactly %', def.answer_values;
  end if;
  return new;
end;
$$;

drop trigger if exists quiz_variants_check on public.quiz_variants;
create trigger quiz_variants_check
  before insert or update of content on public.quiz_variants
  for each row execute function public.quiz_check_variant();

-- ---------------------------------------------------------------------------------------
-- Experiments
-- ---------------------------------------------------------------------------------------

create table if not exists public.quiz_experiments (
  id uuid primary key default gen_random_uuid(),
  quiz text not null,
  step smallint not null,
  control_id uuid not null references public.quiz_variants(id) on delete cascade,
  challenger_id uuid not null references public.quiz_variants(id) on delete cascade,
  -- won: the challenger shipped. lost: the control stayed. stopped: ended by staff or by
  -- running past max_days without a clear result; the control stayed.
  status text not null default 'running' check (status in ('running', 'won', 'lost', 'stopped')),
  -- Per arm { sessions, views, advances, completed }, plus probability and lift, when it ends.
  result jsonb,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  ended_by uuid references public.profiles(id) on delete set null
);

create unique index if not exists quiz_experiments_one_running on public.quiz_experiments (quiz) where status = 'running';
create index if not exists quiz_experiments_recent on public.quiz_experiments (quiz, started_at desc);

-- ---------------------------------------------------------------------------------------
-- Visitors
-- ---------------------------------------------------------------------------------------

create table if not exists public.quiz_sessions (
  id uuid primary key default gen_random_uuid(),
  quiz text not null references public.quiz_settings(quiz) on delete cascade,
  -- { "1": variant id, "2": variant id, ... }: the version of each step this visitor sees.
  assignments jsonb not null,
  -- { "1": answer value, ... }
  answers jsonb not null default '{}'::jsonb,
  -- { referrer, utm_source, utm_medium, utm_campaign, utm_content }
  context jsonb not null default '{}'::jsonb check (pg_column_size(context) <= 2048),
  result text check (result in ('call', 'guide')),
  email text,
  quote_id uuid references public.quotes(id) on delete set null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists quiz_sessions_recent on public.quiz_sessions (quiz, created_at desc);

create table if not exists public.quiz_events (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.quiz_sessions(id) on delete cascade,
  step smallint not null,
  kind text not null check (kind in ('view', 'answer')),
  value text,
  created_at timestamptz not null default now(),
  unique (session_id, step, kind)
);

-- ---------------------------------------------------------------------------------------
-- Row level security: staff read everything; all writes go through the functions below.
-- ---------------------------------------------------------------------------------------

alter table public.quiz_settings enable row level security;
alter table public.quiz_steps enable row level security;
alter table public.quiz_variants enable row level security;
alter table public.quiz_experiments enable row level security;
alter table public.quiz_sessions enable row level security;
alter table public.quiz_events enable row level security;

drop policy if exists "Staff read quiz settings" on public.quiz_settings;
create policy "Staff read quiz settings" on public.quiz_settings for select using (public.is_staff());
drop policy if exists "Admins update quiz settings" on public.quiz_settings;
create policy "Admins update quiz settings" on public.quiz_settings for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Staff read quiz steps" on public.quiz_steps;
create policy "Staff read quiz steps" on public.quiz_steps for select using (public.is_staff());
drop policy if exists "Staff read quiz variants" on public.quiz_variants;
create policy "Staff read quiz variants" on public.quiz_variants for select using (public.is_staff());
drop policy if exists "Staff read quiz experiments" on public.quiz_experiments;
create policy "Staff read quiz experiments" on public.quiz_experiments for select using (public.is_staff());
drop policy if exists "Staff read quiz sessions" on public.quiz_sessions;
create policy "Staff read quiz sessions" on public.quiz_sessions for select using (public.is_staff());
drop policy if exists "Staff read quiz events" on public.quiz_events;
create policy "Staff read quiz events" on public.quiz_events for select using (public.is_staff());

drop trigger if exists quiz_settings_touch on public.quiz_settings;
create trigger quiz_settings_touch before update on public.quiz_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------------------
-- Visitor functions
-- ---------------------------------------------------------------------------------------

create or replace function public.quiz_start(p_quiz text, p_context jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  st record;
  chosen uuid;
  exp public.quiz_experiments;
  v_assignments jsonb := '{}'::jsonb;
  steps jsonb := '[]'::jsonb;
  ctx jsonb := '{}'::jsonb;
  k text;
  v_session uuid;
begin
  if not exists (select 1 from public.quiz_settings where quiz = p_quiz) then
    raise exception 'unknown quiz';
  end if;

  select * into exp from public.quiz_experiments where quiz = p_quiz and status = 'running';

  for st in
    select s.step, v.id as live_id
    from public.quiz_steps s
    join public.quiz_variants v on v.quiz = s.quiz and v.step = s.step and v.status = 'live'
    where s.quiz = p_quiz
    order by s.step
  loop
    chosen := st.live_id;
    if exp.id is not null and exp.step = st.step and random() < 0.5 then
      chosen := exp.challenger_id;
    end if;
    v_assignments := v_assignments || jsonb_build_object(st.step::text, chosen);
    steps := steps || jsonb_build_array(jsonb_build_object(
      'step', st.step,
      'variant_id', chosen,
      'content', (select content from public.quiz_variants where id = chosen)
    ));
  end loop;

  if jsonb_array_length(steps) = 0 then
    raise exception 'quiz has no live steps';
  end if;

  if jsonb_typeof(p_context) = 'object' then
    foreach k in array array['referrer', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content'] loop
      if jsonb_typeof(p_context -> k) = 'string' then
        ctx := ctx || jsonb_build_object(k, left(p_context ->> k, 300));
      end if;
    end loop;
  end if;

  insert into public.quiz_sessions (quiz, assignments, context)
  values (p_quiz, v_assignments, ctx)
  returning id into v_session;

  return jsonb_build_object('session_id', v_session, 'steps', steps);
end;
$$;

create or replace function public.quiz_track(p_session uuid, p_step integer, p_kind text, p_value text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  sess public.quiz_sessions;
  def public.quiz_steps;
  allowed text[];
begin
  select * into sess from public.quiz_sessions where id = p_session for update;
  if sess.id is null or sess.completed_at is not null or sess.created_at < now() - interval '1 day' then
    raise exception 'quiz session is not open';
  end if;
  select * into def from public.quiz_steps where quiz = sess.quiz and step = p_step;
  if def.step is null then
    raise exception 'unknown quiz step';
  end if;

  if p_kind = 'view' then
    if p_step > 1 and not exists (
      select 1 from public.quiz_events where session_id = p_session and step = p_step - 1 and kind = 'answer'
    ) then
      raise exception 'quiz steps must be answered in order';
    end if;
    insert into public.quiz_events (session_id, step, kind) values (p_session, p_step, 'view')
    on conflict do nothing;

  elsif p_kind = 'answer' then
    if def.kind <> 'choice' then
      raise exception 'this step is answered by quiz_finish';
    end if;
    if not exists (select 1 from public.quiz_events where session_id = p_session and step = p_step and kind = 'view') then
      raise exception 'quiz step answered before it was shown';
    end if;
    select array_agg(o ->> 'value') into allowed
      from public.quiz_variants v, jsonb_array_elements(v.content -> 'options') o
      where v.id = (sess.assignments ->> p_step::text)::uuid;
    if p_value is null or not (p_value = any (allowed)) then
      raise exception 'not an answer this step allows';
    end if;
    -- Changing an answer (going back) keeps the first answer event, so step conversion counts
    -- each visitor once, but the answer used for the result is the latest.
    insert into public.quiz_events (session_id, step, kind, value) values (p_session, p_step, 'answer', p_value)
    on conflict do nothing;
    update public.quiz_sessions set answers = answers || jsonb_build_object(p_step::text, p_value) where id = p_session;

  else
    raise exception 'unknown quiz event';
  end if;
end;
$$;

create or replace function public.quiz_finish(p_session uuid, p_email text, p_name text default null, p_company text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  sess public.quiz_sessions;
  last_step smallint;
  v_email text := lower(trim(coalesce(p_email, '')));
  v_name text := nullif(left(trim(coalesce(p_name, '')), 120), '');
  v_company text := nullif(left(trim(coalesce(p_company, '')), 160), '');
  answered integer;
  outcome text;
  qty integer;
  v_quote uuid;
begin
  select * into sess from public.quiz_sessions where id = p_session for update;
  if sess.id is null then
    raise exception 'quiz session is not open';
  end if;
  if sess.completed_at is not null then
    return jsonb_build_object('result', sess.result);
  end if;
  if sess.created_at < now() - interval '1 day' then
    raise exception 'quiz session is not open';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then
    raise exception 'invalid email';
  end if;

  select max(step) into last_step from public.quiz_steps where quiz = sess.quiz;
  select count(*) into answered from public.quiz_steps s
    where s.quiz = sess.quiz and s.kind = 'choice' and sess.answers ? s.step::text;
  if answered < (select count(*) from public.quiz_steps where quiz = sess.quiz and kind = 'choice')
     or not exists (select 1 from public.quiz_events where session_id = p_session and step = last_step and kind = 'view') then
    raise exception 'quiz is not finished';
  end if;

  outcome := case
    when sess.answers ->> '3' in ('100_250', '250_1000', '1000_plus')
     and sess.answers ->> '4' in ('within_2m', '2_4m') then 'call'
    else 'guide'
  end;
  qty := case sess.answers ->> '3'
    when '100_250' then 100
    when '250_1000' then 250
    when '1000_plus' then 1000
    else 50
  end;

  insert into public.quotes (customer_id, contact_name, contact_email, company_name, product_type, quantity, details)
  values (
    auth.uid(),
    v_name,
    v_email,
    v_company,
    'Merch quiz',
    qty,
    concat_ws(E'\n',
      'MERCH QUIZ (' || case outcome when 'call' then 'hot lead: offered a call' else 'sent the spec sheets' end || ')',
      'Biggest problem: ' || (sess.answers ->> '1'),
      'Made today by: ' || (sess.answers ->> '2'),
      'First run: ' || (sess.answers ->> '3'),
      'Needed: ' || (sess.answers ->> '4'),
      nullif('Came from: ' || concat_ws(' / ', sess.context ->> 'utm_source', sess.context ->> 'utm_campaign', sess.context ->> 'referrer'), 'Came from: ')
    )
  )
  returning id into v_quote;

  insert into public.quiz_events (session_id, step, kind, value) values (p_session, last_step, 'answer', 'email')
  on conflict do nothing;
  update public.quiz_sessions
    set completed_at = now(), result = outcome, email = v_email, quote_id = v_quote
    where id = p_session;

  return jsonb_build_object('result', outcome);
end;
$$;

revoke all on function public.quiz_start(text, jsonb) from public, anon, authenticated;
revoke all on function public.quiz_track(uuid, integer, text, text) from public, anon, authenticated;
revoke all on function public.quiz_finish(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.quiz_start(text, jsonb) to anon, authenticated;
grant execute on function public.quiz_track(uuid, integer, text, text) to anon, authenticated;
grant execute on function public.quiz_finish(uuid, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------------------
-- Numbers: per step and version, how many visitors saw it, answered it and finished the quiz.
-- Counts sessions that started on or after p_since. Staff and the service role only (RLS).
-- ---------------------------------------------------------------------------------------

create or replace function public.quiz_step_stats(p_quiz text, p_since timestamptz)
returns table (step smallint, variant_id uuid, sessions bigint, views bigint, advances bigint, completed bigint)
language sql
stable
set search_path = ''
as $$
  with a as (
    select s.id as session_id, s.completed_at, kv.key::smallint as step, kv.value::uuid as variant_id
    from public.quiz_sessions s, jsonb_each_text(s.assignments) kv
    where s.quiz = p_quiz and s.created_at >= p_since
  )
  select a.step, a.variant_id,
    count(*) as sessions,
    count(vw.id) as views,
    count(an.id) as advances,
    count(a.completed_at) as completed
  from a
  left join public.quiz_events vw on vw.session_id = a.session_id and vw.step = a.step and vw.kind = 'view'
  left join public.quiz_events an on an.session_id = a.session_id and an.step = a.step and an.kind = 'answer'
  group by a.step, a.variant_id
  order by a.step;
$$;

revoke all on function public.quiz_step_stats(text, timestamptz) from public, anon, authenticated;
grant execute on function public.quiz_step_stats(text, timestamptz) to authenticated, service_role;

-- ---------------------------------------------------------------------------------------
-- Changing versions and experiments. Staff call the first three from /admin/quiz; the
-- optimizer (service role) calls quiz_begin_experiment and quiz_end_experiment.
-- ---------------------------------------------------------------------------------------

create or replace function public.quiz_propose(p_quiz text, p_step integer, p_content jsonb, p_rationale text default '')
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;
  insert into public.quiz_variants (quiz, step, content, status, origin, rationale, created_by, decided_by, decided_at, parent_id)
  values (
    p_quiz, p_step, p_content, 'ready', 'staff', left(coalesce(p_rationale, ''), 1000), auth.uid(), auth.uid(), now(),
    (select id from public.quiz_variants where quiz = p_quiz and step = p_step and status = 'live')
  )
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.quiz_review(p_variant uuid, p_approve boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;
  update public.quiz_variants
    set status = case when p_approve then 'ready' else 'rejected' end, decided_by = auth.uid(), decided_at = now()
    where id = p_variant and status in ('pending', 'ready');
  if not found then
    raise exception 'only a version waiting for review or a test can be changed';
  end if;
end;
$$;

-- Ends the test now and keeps the current version. Used by staff from /admin/quiz.
create or replace function public.quiz_stop_experiment(p_experiment uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;
  perform public.quiz_end_experiment_internal(p_experiment, 'stopped', null, auth.uid());
end;
$$;

create or replace function public.quiz_end_experiment_internal(p_experiment uuid, p_outcome text, p_result jsonb, p_by uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  exp public.quiz_experiments;
begin
  select * into exp from public.quiz_experiments where id = p_experiment and status = 'running' for update;
  if exp.id is null then
    raise exception 'that test is not running';
  end if;
  if p_outcome = 'won' then
    update public.quiz_variants set status = 'retired', decided_at = now() where id = exp.control_id;
    update public.quiz_variants set status = 'live', decided_at = now() where id = exp.challenger_id;
  elsif p_outcome in ('lost', 'stopped') then
    update public.quiz_variants set status = 'retired', decided_at = now() where id = exp.challenger_id;
  else
    raise exception 'unknown outcome';
  end if;
  update public.quiz_experiments
    set status = p_outcome, result = p_result, ended_at = now(), ended_by = p_by
    where id = p_experiment;
end;
$$;

create or replace function public.quiz_end_experiment(p_experiment uuid, p_outcome text, p_result jsonb)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  select public.quiz_end_experiment_internal(p_experiment, p_outcome, p_result, null);
$$;

create or replace function public.quiz_begin_experiment(p_challenger uuid)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  ch public.quiz_variants;
  control uuid;
  exp_id uuid;
begin
  select * into ch from public.quiz_variants where id = p_challenger and status = 'ready' for update;
  if ch.id is null then
    raise exception 'only an approved version can be tested';
  end if;
  select id into control from public.quiz_variants where quiz = ch.quiz and step = ch.step and status = 'live';
  update public.quiz_variants set status = 'challenger' where id = ch.id;
  insert into public.quiz_experiments (quiz, step, control_id, challenger_id)
  values (ch.quiz, ch.step, control, ch.id)
  returning id into exp_id;
  return exp_id;
end;
$$;

revoke all on function public.quiz_propose(text, integer, jsonb, text) from public, anon, authenticated;
revoke all on function public.quiz_review(uuid, boolean) from public, anon, authenticated;
revoke all on function public.quiz_stop_experiment(uuid) from public, anon, authenticated;
revoke all on function public.quiz_end_experiment_internal(uuid, text, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.quiz_end_experiment(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.quiz_begin_experiment(uuid) from public, anon, authenticated;
grant execute on function public.quiz_propose(text, integer, jsonb, text) to authenticated;
grant execute on function public.quiz_review(uuid, boolean) to authenticated;
grant execute on function public.quiz_stop_experiment(uuid) to authenticated;
grant execute on function public.quiz_end_experiment(uuid, text, jsonb) to service_role;
grant execute on function public.quiz_begin_experiment(uuid) to service_role;

-- ---------------------------------------------------------------------------------------
-- The merch quiz and the first version of each step
-- ---------------------------------------------------------------------------------------

insert into public.quiz_settings (quiz) values ('merch') on conflict do nothing;

insert into public.quiz_steps (quiz, step, key, kind, answer_values) values
  ('merch', 1, 'problem', 'choice', array['margins', 'quality', 'minimums', 'starting']),
  ('merch', 2, 'current', 'choice', array['pod', 'local_printer', 'factory', 'none']),
  ('merch', 3, 'quantity', 'choice', array['under_100', '100_250', '250_1000', '1000_plus']),
  ('merch', 4, 'timeline', 'choice', array['within_2m', '2_4m', 'later', 'exploring']),
  ('merch', 5, 'contact', 'email', '{}')
on conflict do nothing;

insert into public.quiz_variants (quiz, step, status, origin, content)
select 'merch', v.step, 'live', 'seed', v.content::jsonb
from (values
  (1, '{"question": "What''s the biggest problem with your merch right now?", "hint": "", "layout": "list", "options": [
        {"value": "margins", "label": "Print-on-demand leaves me almost no margin"},
        {"value": "quality", "label": "The blanks feel cheap and don''t last"},
        {"value": "minimums", "label": "Factories want thousands of units"},
        {"value": "starting", "label": "I haven''t made any merch yet"}]}'),
  (2, '{"question": "How is it made today?", "hint": "", "layout": "list", "options": [
        {"value": "pod", "label": "A print-on-demand service"},
        {"value": "local_printer", "label": "A local printer on bought-in blanks"},
        {"value": "factory", "label": "A factory abroad"},
        {"value": "none", "label": "Nothing yet"}]}'),
  (3, '{"question": "How many pieces would a first run be?", "hint": "Across all styles and sizes.", "layout": "grid", "options": [
        {"value": "under_100", "label": "Under 100"},
        {"value": "100_250", "label": "100 to 250"},
        {"value": "250_1000", "label": "250 to 1,000"},
        {"value": "1000_plus", "label": "Over 1,000"}]}'),
  (4, '{"question": "When do you need it?", "hint": "", "layout": "grid", "options": [
        {"value": "within_2m", "label": "Within 2 months"},
        {"value": "2_4m", "label": "In 2 to 4 months"},
        {"value": "later", "label": "Later this year"},
        {"value": "exploring", "label": "Just exploring"}]}'),
  (5, '{"question": "Where should we send your results?", "hint": "We''ll reply from a real person, not a mailing list.", "layout": "list", "options": []}')
) as v(step, content)
where not exists (select 1 from public.quiz_variants q where q.quiz = 'merch' and q.step = v.step);
