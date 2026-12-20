-- Handwritten letters to outreach prospects, and one pipeline view across every channel.
--
-- A letter belongs to a prospect (008). The letters edge function researches the business from
-- its own website and Companies House, writes the letter, and later hands approved letters to
-- Scribeless, which handwrites and posts them. Each letter carries a QR code to /quiz tagged
-- utm_source=letter&utm_content=<slug>, so a scan shows up as a quiz session (010) for that prospect.
--
-- Staff read letters and approve or reject them through letters_review(); everything else is
-- written by the edge function with the service role.

create table if not exists public.letter_settings (
  id boolean primary key default true check (id),
  -- dry: sending only lists what would go. draft: adds recipients to Scribeless unpaid.
  -- live: also opens checkout, which returns a payment link someone must still pay.
  mode text not null default 'dry' check (mode in ('dry', 'draft', 'live')),
  model text not null default 'anthropic/claude-sonnet-5.5' check (char_length(model) between 3 and 100),
  campaign text not null default 'letters' check (campaign ~ '^[a-z0-9-]{1,40}$'),
  landing_url text not null
    default 'https://kazimanufacturing.com/quiz/?utm_source=letter&utm_campaign={campaign}&utm_content={slug}'
    check (landing_url ~ '^https://' and landing_url like '%{slug}%'),
  sender_name text not null default '' check (char_length(sender_name) <= 80),
  sender_company text not null default 'Kazi Manufacturing' check (char_length(sender_company) <= 80),
  scribeless_campaign_id text check (scribeless_campaign_id is null or scribeless_campaign_id ~ '^[A-Za-z0-9_-]{1,80}$'),
  cost_per_letter_pence integer not null default 199 check (cost_per_letter_pence between 0 and 10000),
  updated_at timestamptz not null default now()
);

insert into public.letter_settings (id) values (true) on conflict do nothing;

create table if not exists public.outreach_letters (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null unique references public.outreach_prospects(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,48}$'),
  -- new -> researched -> written | needs_edit -> approved | rejected -> queued -> awaiting_payment -> sent
  -- Research can also end in no_facts, no_address or inactive (company dissolved), or failed.
  status text not null default 'new' check (status in (
    'new', 'failed', 'no_facts', 'no_address', 'inactive', 'researched', 'written', 'needs_edit',
    'approved', 'rejected', 'queued', 'awaiting_payment', 'sent'
  )),
  status_detail text,
  -- [{ fact, quote, url }]: every quote was found word for word on the page it cites.
  facts jsonb not null default '[]'::jsonb check (jsonb_typeof(facts) = 'array'),
  -- { firstName, lastName, role, source: website | companies_house, url }
  recipient jsonb,
  -- { address1, address2, city, postalCode, country, source, url }
  address jsonb,
  pages text[] not null default '{}',
  body text check (body is null or char_length(body) <= 2000),
  problems text[] not null default '{}',
  landing_url text,
  scribeless_recipient_id text,
  checkout_url text,
  researched_at timestamptz,
  written_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  queued_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint outreach_letters_sendable check (
    status not in ('approved', 'queued', 'awaiting_payment', 'sent')
    or (body is not null and address is not null and landing_url is not null and cardinality(problems) = 0)
  )
);

create index if not exists outreach_letters_status on public.outreach_letters (status);
create index if not exists quiz_sessions_utm_content on public.quiz_sessions ((context ->> 'utm_content'));
create index if not exists quiz_sessions_email on public.quiz_sessions (lower(email)) where email is not null;
create index if not exists quotes_contact_email on public.quotes (lower(contact_email)) where contact_email is not null;

alter table public.letter_settings enable row level security;
alter table public.outreach_letters enable row level security;

drop policy if exists "Staff read letter settings" on public.letter_settings;
create policy "Staff read letter settings" on public.letter_settings for select using (public.is_staff());
drop policy if exists "Admins update letter settings" on public.letter_settings;
create policy "Admins update letter settings" on public.letter_settings for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Staff read letters" on public.outreach_letters;
create policy "Staff read letters" on public.outreach_letters for select using (public.is_staff());

drop trigger if exists letter_settings_touch on public.letter_settings;
create trigger letter_settings_touch before update on public.letter_settings
  for each row execute function public.touch_updated_at();
drop trigger if exists outreach_letters_touch on public.outreach_letters;
create trigger outreach_letters_touch before update on public.outreach_letters
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------------------
-- Staff functions
-- ---------------------------------------------------------------------------------------

-- Starts a letter for each given prospect (or every prospect with a website, when p_prospects is
-- null) that doesn't have one, skipping anyone on the do-not-contact list. Returns how many.
create or replace function public.letters_add(p_prospects uuid[] default null)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  p record;
  v_base text;
  v_slug text;
  v_added integer := 0;
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;
  for p in
    select pr.id, pr.company, pr.email, pr.email_domain
      from public.outreach_prospects pr
     where (p_prospects is null or pr.id = any (p_prospects))
       and coalesce(btrim(pr.website), '') <> ''
       and pr.status not in ('customer', 'not_interested', 'bounced', 'unsubscribed')
       and not exists (select 1 from public.outreach_letters l where l.prospect_id = pr.id)
       and not exists (
         select 1 from public.outreach_suppressions s where s.value in (pr.email, pr.email_domain)
       )
  loop
    v_base := left(btrim(regexp_replace(lower(coalesce(nullif(btrim(p.company), ''), split_part(p.email_domain, '.', 1))), '[^a-z0-9]+', '-', 'g'), '-'), 40);
    if v_base = '' then
      v_base := 'letter';
    end if;
    v_slug := v_base;
    while exists (select 1 from public.outreach_letters where slug = v_slug) loop
      v_slug := v_base || '-' || substr(md5(random()::text), 1, 4);
    end loop;
    insert into public.outreach_letters (prospect_id, slug) values (p.id, v_slug);
    v_added := v_added + 1;
  end loop;
  return v_added;
end;
$$;

-- Approves or rejects written letters. Only a clean letter (status written) can be approved; a
-- rejected or approved letter can be moved back the other way until it is queued.
create or replace function public.letters_review(p_letters uuid[], p_approve boolean)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;
  update public.outreach_letters
     set status = case when p_approve then 'approved' else 'rejected' end,
         reviewed_by = auth.uid(),
         reviewed_at = now()
   where id = any (p_letters)
     and (
       (p_approve and status in ('written', 'rejected') and cardinality(problems) = 0)
       or (not p_approve and status in ('written', 'needs_edit', 'approved'))
     );
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- After the Scribeless payment link has been paid, staff mark those letters as sent.
create or replace function public.letters_mark_sent(p_letters uuid[])
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;
  update public.outreach_letters
     set status = 'sent', sent_at = now()
   where id = any (p_letters) and status = 'awaiting_payment';
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- One row per prospect with where they are on every channel: emails sent and replies, their
-- letter, the quiz session that came from it (or from their email address), and any quote.
-- security invoker: row level security keeps it to staff.
create or replace function public.outreach_pipeline()
returns table (
  prospect_id uuid,
  company text,
  first_name text,
  last_name text,
  email text,
  segment text,
  prospect_status text,
  emails_sent integer,
  first_email_at timestamptz,
  last_email_at timestamptz,
  replied_at timestamptz,
  letter_id uuid,
  letter_slug text,
  letter_status text,
  letter_sent_at timestamptz,
  quiz_session_id uuid,
  quiz_source text,
  quiz_started_at timestamptz,
  quiz_completed_at timestamptz,
  quiz_result text,
  quote_id uuid,
  quote_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    p.id,
    p.company,
    p.first_name,
    p.last_name,
    p.email,
    coalesce(nullif(p.fields ->> 'segment', ''), p.tags[1]),
    p.status,
    coalesce(m.sent, 0)::integer,
    m.first_at,
    m.last_at,
    p.replied_at,
    l.id,
    l.slug,
    l.status,
    l.sent_at,
    q.id,
    q.source,
    q.created_at,
    q.completed_at,
    q.result,
    coalesce(q.quote_id, qt.id),
    qt.created_at
  from public.outreach_prospects p
  left join lateral (
    select count(*) as sent, min(occurred_at) as first_at, max(occurred_at) as last_at
      from public.outreach_messages
     where prospect_id = p.id and kind = 'sequence' and direction = 'outbound'
  ) m on true
  left join public.outreach_letters l on l.prospect_id = p.id
  left join lateral (
    select s.id, coalesce(s.context ->> 'utm_source', 'direct') as source, s.created_at, s.completed_at, s.result, s.quote_id
      from public.quiz_sessions s
     where (l.slug is not null and s.context ->> 'utm_source' = 'letter' and s.context ->> 'utm_content' = l.slug)
        or lower(s.email) = p.email
     order by s.completed_at desc nulls last, s.created_at desc
     limit 1
  ) q on true
  left join lateral (
    select t.id, t.created_at
      from public.quotes t
     where t.id = q.quote_id or lower(t.contact_email) = p.email
     order by t.created_at
     limit 1
  ) qt on true
  order by greatest(m.last_at, l.sent_at, q.created_at, qt.created_at, p.updated_at) desc nulls last;
$$;

revoke all on function public.letters_add(uuid[]) from public, anon, authenticated;
revoke all on function public.letters_review(uuid[], boolean) from public, anon, authenticated;
revoke all on function public.letters_mark_sent(uuid[]) from public, anon, authenticated;
revoke all on function public.outreach_pipeline() from public, anon, authenticated;
grant execute on function public.letters_add(uuid[]) to authenticated;
grant execute on function public.letters_review(uuid[], boolean) to authenticated;
grant execute on function public.letters_mark_sent(uuid[]) to authenticated;
grant execute on function public.outreach_pipeline() to authenticated;
