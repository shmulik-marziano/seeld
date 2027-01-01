-- 21: reading measurement of the annual letters (20261231200000): who may write and read it, merging of reports, limits,
-- retention and the totals. Runs as postgres.
begin;
select no_plan();

select ok(has_function_privilege('service_role', 'api.letter_read_record(uuid, text, jsonb)', 'execute'), 'service_role records');
select ok(not has_function_privilege('anon', 'api.letter_read_record(uuid, text, jsonb)', 'execute')
          and not has_function_privilege('authenticated', 'api.letter_read_record(uuid, text, jsonb)', 'execute'), 'API roles cannot record');
select ok(not has_function_privilege('anon', 'ops.letter_read_stats(text)', 'execute')
          and not has_function_privilege('authenticated', 'ops.letter_read_stats(text)', 'execute')
          and not has_function_privilege('service_role', 'ops.letter_read_stats(text)', 'execute'), 'the totals are for the owner only');
select set_eq($$ select column_name::text from information_schema.columns where table_schema = 'ops' and table_name = 'letter_reads' $$,
  $$ values ('visit'), ('letter'), ('started_at'), ('last_at'), ('again'), ('device'), ('pages'), ('first_page'), ('max_page'),
            ('seen'), ('turns'), ('seconds'), ('touched'), ('clicks') $$, 'exactly these columns: nothing that names a person');

create function pg_temp.r(p_max int, p_turns int, p_seconds int, p_more jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('device', 'phone', 'pages', 26, 'first', 1, 'max', p_max, 'seen', p_max, 'turns', p_turns,
                            'seconds', p_seconds, 'touched', p_turns > 0, 'clicks', '{}'::jsonb) || p_more $$;
create function pg_temp.id(n int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;

-- a reader: three reports, the last one arriving out of order
select ok(api.letter_read_record(pg_temp.id(1), 'test-1', pg_temp.r(1, 0, 2)), 'an opening is stored');
select ok(api.letter_read_record(pg_temp.id(1), 'test-1', pg_temp.r(26, 25, 400, '{"clicks": {"/calculators": 2, "pdf": 1}}')), 'a later report');
select ok(api.letter_read_record(pg_temp.id(1), 'test-1', pg_temp.r(12, 11, 90, '{"clicks": {"/calculators": 1}}')), 'an old report arriving late');
select is((select (max_page, turns, seconds, touched)::text from ops.letter_reads where visit = pg_temp.id(1)), '(26,25,400,t)', 'numbers only go up');
select is((select clicks from ops.letter_reads where visit = pg_temp.id(1)), '{"/calculators": 2, "pdf": 1}'::jsonb, 'clicks keep the highest count');
-- turned a few pages for 40 s; only opened; refreshed
select api.letter_read_record(pg_temp.id(2), 'test-1', pg_temp.r(5, 4, 40, '{"device": "computer", "clicks": {"/calculators": 1}}'));
select api.letter_read_record(pg_temp.id(3), 'test-1', pg_temp.r(1, 0, 6));
select api.letter_read_record(pg_temp.id(4), 'test-1', pg_temp.r(3, 2, 100, '{"again": true}'));
select api.letter_read_record(pg_temp.id(5), 'test-2', pg_temp.r(9, 8, 100));

select is((select jsonb_build_object('opens', s -> 'opens', 'visits', s -> 'visits', 'turned', s -> 'turned', 'read', s -> 'read',
                                     'finished', s -> 'finished', 'untouched', s -> 'untouched', 'pages', s -> 'pages')
             from ops.letter_read_stats('test-1') s),
  '{"opens": 4, "visits": 3, "turned": 2, "read": 1, "finished": 1, "untouched": 1, "pages": 26}'::jsonb, 'totals of one letter');
select is((select s -> 'time' from ops.letter_read_stats('test-1') s),
  '{"under_30": 1, "to_60": 1, "to_180": 0, "to_600": 1, "over_600": 0}'::jsonb, 'time groups add up to the visits');
select is((select jsonb_build_array(s #> '{reach,0}', s #> '{reach,4}', s #> '{reach,5}', s #> '{reach,25}', jsonb_array_length(s -> 'reach'))
             from ops.letter_read_stats('test-1') s), '[3, 2, 1, 1, 26]'::jsonb, 'how many reached each page');
select is((select s #> '{clicks,0}' from ops.letter_read_stats('test-1') s), '{"link": "/calculators", "visits": 2}'::jsonb, 'links by visits');
select is((select s -> 'opens' from ops.letter_read_stats('never-sent') s), '0'::jsonb, 'an unknown letter gives zeros');

-- refusals
select throws_ok($$ select api.letter_read_record(null, 'test-1', pg_temp.r(1, 0, 1)) $$, 'PT400', 'invalid_input:visit', 'a visit is required');
select throws_ok($$ select api.letter_read_record(pg_temp.id(9), 'Bad Letter', pg_temp.r(1, 0, 1)) $$, 'PT400', 'invalid_input:letter', 'letter alphabet');
select throws_ok($$ select api.letter_read_record(pg_temp.id(9), 'test-1', pg_temp.r(1, 0, 1, '{"device": "tv"}')) $$, 'PT400', 'invalid_input:report', 'device list');
select throws_ok($$ select api.letter_read_record(pg_temp.id(9), 'test-1', pg_temp.r(1, 0, 1, '{"clicks": {"a@b.c": 1}}')) $$, 'PT400', 'invalid_input:clicks', 'an address is not a link name');
select is((select count(*)::int from ops.letter_reads where visit = pg_temp.id(9)), 0, 'nothing refused was stored');

-- retention and the visit window
update ops.letter_reads set started_at = now() - interval '3 days' where visit = pg_temp.id(2);
select is(api.letter_read_record(pg_temp.id(2), 'test-1', pg_temp.r(20, 19, 900)), false, 'an opening closes after two days');
update ops.letter_reads set started_at = now() - interval '401 days' where visit = pg_temp.id(3);
select api.letter_read_record(pg_temp.id(6), 'test-1', pg_temp.r(1, 0, 3));
select is((select count(*)::int from ops.letter_reads where visit = pg_temp.id(3)), 0, 'rows older than 400 days are deleted');

-- the hourly cap stops new openings, not the reports of open ones
update ops.rate_limits set hits = 1500 where bucket = 'letter_read';
select is(api.letter_read_record(pg_temp.id(7), 'test-1', pg_temp.r(1, 0, 3)), false, 'over the cap a new opening is not stored');
select is(api.letter_read_record(pg_temp.id(6), 'test-1', pg_temp.r(4, 3, 30)), true, 'an open one still reports');

select * from finish();
rollback;
