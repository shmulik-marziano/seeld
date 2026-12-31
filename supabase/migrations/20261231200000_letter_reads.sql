-- Reading measurement of the annual letters (/letters/<issue>): how many opened, turned pages, how far, for how long.
--
-- One row per opening. The key is a random number made in the page's memory and gone when the page closes, so two rows are
-- never known to be the same person. No name, address, IP, user agent, recipient id or referrer is stored or accepted.
-- Written only by the letter-read edge function (service_role); read by the owner through ops.letter_read_stats.
-- Additive: touches no existing table, function, policy or cron job.

create table ops.letter_reads (
  visit      uuid primary key,
  letter     text not null check (letter ~ '^[a-z0-9-]{1,40}$'),
  started_at timestamptz not null default now(),
  last_at    timestamptz not null default now(),
  again      boolean not null default false,                                  -- a refresh or the Back button, not a new visit
  device     text not null check (device in ('phone', 'tablet', 'computer')),
  pages      smallint not null check (pages between 0 and 200),               -- pages in the letter at that moment
  first_page smallint not null check (first_page between 0 and 200),
  max_page   smallint not null check (max_page between 0 and 200),
  seen       smallint not null check (seen between 0 and 200),                -- different pages that were on screen
  turns      smallint not null check (turns between 0 and 2000),
  seconds    integer not null check (seconds between 0 and 86400),            -- on screen and in use; idle time is not counted
  touched    boolean not null default false,                                  -- any tap, key or wheel at all
  clicks     jsonb not null default '{}'::jsonb check (jsonb_typeof(clicks) = 'object')
);
create index letter_reads_letter_started_idx on ops.letter_reads (letter, started_at);
alter table ops.letter_reads enable row level security;
revoke all on ops.letter_reads from public, anon, authenticated;
create policy deny_api_roles on ops.letter_reads for all to anon, authenticated using (false) with check (false);
comment on table ops.letter_reads is 'Anonymous reading counts of the annual letters; rows are deleted after 400 days';

-- One report from an open letter. Later reports of the same opening only ever raise its numbers, so the order in which
-- they arrive does not matter. Returns false when the hourly cap on new openings is full (nothing is stored).
create or replace function api.letter_read_record(p_visit uuid, p_letter text, p_report jsonb)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  v_clicks jsonb; v_started timestamptz; n_pages integer; n_first integer; n_max integer; n_seen integer; n_turns integer; n_sec integer;
begin
  if p_visit is null then raise exception 'invalid_input:visit' using errcode = 'PT400'; end if;
  if p_letter is null or p_letter !~ '^[a-z0-9-]{1,40}$' then raise exception 'invalid_input:letter' using errcode = 'PT400'; end if;
  if p_report is null or jsonb_typeof(p_report) <> 'object' or octet_length(p_report::text) > 6000
     or coalesce(p_report ->> 'device', '') not in ('phone', 'tablet', 'computer')
     or exists (select 1 from unnest(array['pages', 'first', 'max', 'seen', 'turns', 'seconds']) k
                 where coalesce(p_report ->> k, '') !~ '^[0-9]{1,5}$')
     or jsonb_typeof(coalesce(p_report -> 'clicks', '{}'::jsonb)) <> 'object' then
    raise exception 'invalid_input:report' using errcode = 'PT400';
  end if;
  n_pages := least((p_report ->> 'pages')::integer, 200);
  n_first := least((p_report ->> 'first')::integer, 200);
  n_max   := least((p_report ->> 'max')::integer, 200);
  n_seen  := least((p_report ->> 'seen')::integer, 200);
  n_turns := least((p_report ->> 'turns')::integer, 2000);
  n_sec   := least((p_report ->> 'seconds')::integer, 86400);
  if (select count(*) from jsonb_each_text(coalesce(p_report -> 'clicks', '{}'::jsonb)) c
       where c.key !~ '^[a-z0-9:/?=&#._-]{1,80}$' or c.value !~ '^[0-9]{1,2}$') > 0
     or (select count(*) from jsonb_object_keys(coalesce(p_report -> 'clicks', '{}'::jsonb))) > 40 then
    raise exception 'invalid_input:clicks' using errcode = 'PT400';
  end if;
  select coalesce(jsonb_object_agg(c.key, c.value::integer), '{}'::jsonb) into v_clicks
    from jsonb_each_text(coalesce(p_report -> 'clicks', '{}'::jsonb)) c;

  select r.started_at into v_started from ops.letter_reads r where r.visit = p_visit and r.letter = p_letter for update;
  if found then
    if v_started < now() - interval '2 days' then return false; end if;
    update ops.letter_reads r set
      last_at  = now(),
      pages    = greatest(r.pages, n_pages),
      first_page = case when r.first_page = 0 then n_first else r.first_page end,
      max_page = greatest(r.max_page, n_max),
      seen     = greatest(r.seen, n_seen),
      turns    = greatest(r.turns, n_turns),
      seconds  = greatest(r.seconds, n_sec),
      touched  = r.touched or coalesce(p_report ->> 'touched', '') = 'true',
      clicks   = (select coalesce(jsonb_object_agg(m.key, m.n), '{}'::jsonb)
                    from (select e.key, max(e.value::integer) n
                            from (select * from jsonb_each_text(r.clicks) union all select * from jsonb_each_text(v_clicks)) e
                           group by e.key order by e.key limit 40) m)
    where r.visit = p_visit;
    return true;
  end if;

  -- one shared counter for everybody: no address reaches this function, so none can be stored
  if not private.check_rate_limit('letter_read', 'all', 1500, interval '1 hour') then return false; end if;
  delete from ops.letter_reads where started_at < now() - interval '400 days';
  insert into ops.letter_reads as r (visit, letter, again, device, pages, first_page, max_page, seen, turns, seconds, touched, clicks)
  values (p_visit, p_letter, coalesce(p_report ->> 'again', '') = 'true', p_report ->> 'device', n_pages, n_first, n_max, n_seen, n_turns,
          n_sec, coalesce(p_report ->> 'touched', '') = 'true', v_clicks)
  on conflict (visit) do nothing;
  return true;
end $$;
revoke all on function api.letter_read_record(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function api.letter_read_record(uuid, text, jsonb) to service_role;

-- Totals for the owner's private view. "read" = turned at least one page and spent a minute or more.
-- Visits leave out refreshes and Back-button returns; opens include them.
create or replace function ops.letter_read_stats(p_letter text)
returns jsonb language sql stable set search_path = '' as $$
  with o as (select * from ops.letter_reads where letter = p_letter),
       v as (select * from o where not again),
       pg as (select coalesce(max(pages), 0)::integer n from o)
  select jsonb_build_object(
    'letter', p_letter,
    'pages', (select n from pg),
    'first_at', (select min(started_at) from o),
    'last_at', (select max(last_at) from o),
    'opens', (select count(*) from o),
    'visits', (select count(*) from v),
    'turned', (select count(*) from v where turns > 0),
    'read', (select count(*) from v where turns > 0 and seconds >= 60),
    'finished', (select count(*) from v where pages > 0 and max_page >= pages),
    'untouched', (select count(*) from v where not touched),
    'median_seconds', (select percentile_cont(0.5) within group (order by seconds) from v where turns > 0),
    'median_max_page', (select percentile_disc(0.5) within group (order by max_page) from v where turns > 0),
    'time', (select jsonb_build_object('under_30', count(*) filter (where seconds < 30),
                                       'to_60', count(*) filter (where seconds >= 30 and seconds < 60),
                                       'to_180', count(*) filter (where seconds >= 60 and seconds < 180),
                                       'to_600', count(*) filter (where seconds >= 180 and seconds < 600),
                                       'over_600', count(*) filter (where seconds >= 600)) from v),
    'reach', (select coalesce(jsonb_agg((select count(*) from v where max_page >= s.p) order by s.p), '[]'::jsonb)
                from generate_series(1, (select n from pg)) s(p)),
    'devices', (select coalesce(jsonb_object_agg(d.device, d.n), '{}'::jsonb) from (select device, count(*) n from v group by device) d),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'visits', d.n, 'turned', d.t) order by d.day), '[]'::jsonb)
               from (select (started_at at time zone 'Asia/Jerusalem')::date as day, count(*) n, count(*) filter (where turns > 0) t
                       from v group by 1) d),
    'clicks', (select coalesce(jsonb_agg(jsonb_build_object('link', c.key, 'visits', c.n) order by c.n desc, c.key), '[]'::jsonb)
                 from (select e.key, count(*) n from o cross join lateral jsonb_object_keys(o.clicks) e(key) group by e.key) c))
$$;
revoke all on function ops.letter_read_stats(text) from public, anon, authenticated;
