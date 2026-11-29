-- 20: client-area login by national id alone (20261129100000). Synthetic values only. Runs as postgres.
-- Vault keys are created inside this rolled-back transaction when absent (same as 16). Never run against the real keys.
begin;
select no_plan();

select set_config('t.has_vault', (to_regclass('vault.secrets') is not null)::text, true);
do $$
begin
  if current_setting('t.has_vault')::boolean then
    if not exists (select 1 from vault.secrets where name = 'pii_enc_key') then
      perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'pii_enc_key');
    end if;
    if not exists (select 1 from vault.secrets where name = 'national_id_hmac_key') then
      perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'national_id_hmac_key');
    end if;
  end if;
end $$;

select ok(not has_function_privilege('service_role', 'private.client_login_start_by_id(text, text, bytea)', 'execute')
          and not has_function_privilege('anon', 'private.client_login_start_by_id(text, text, bytea)', 'execute'), 'by-id helper: no API role');

-- ---------------------------------------------------------------- fixtures (synthetic)
-- A: import + Surense, different mobiles (Surense wins) | B: Surense only | C: import only | D: import inactive + Surense
-- E: Surense only, no mobile | F: Surense tombstone with a mobile | 000000067: nobody
insert into crm.customers (id, agency_id, first_name, last_name, mobile_phone, national_id_hmac, national_id_enc, status) values
  ('c6000000-0000-4000-8000-00000000000a', '5eed0000-0000-4000-8000-000000000001', 'Zz-A', 'Test', '0501234567',
   private.national_id_hmac('000000018'), private.pii_encrypt('000000018'), 'active'),
  ('c6000000-0000-4000-8000-00000000000c', '5eed0000-0000-4000-8000-000000000001', 'Zz-C', 'Test', '0503334444',
   private.national_id_hmac('000000034'), private.pii_encrypt('000000034'), 'active'),
  ('c6000000-0000-4000-8000-00000000000d', '5eed0000-0000-4000-8000-000000000001', 'Zz-D', 'Test', '0505556666',
   private.national_id_hmac('000000042'), private.pii_encrypt('000000042'), 'inactive');
insert into crm.surense_customers (id, national_id_hmac, details_enc, surense_modified_at, deleted_at) values
  ('c6100000-0000-4000-8000-00000000000a', private.national_id_hmac('000000018'),
   private.pii_encrypt('{"firstName":"Zz-A","cellNumber":"+972507654321"}'), now(), null),
  ('c6100000-0000-4000-8000-0000000000a2', private.national_id_hmac('000000018'),
   private.pii_encrypt('{"firstName":"Zz-A-old","cellNumber":"0509990000"}'), now() - interval '30 days', null),
  ('c6100000-0000-4000-8000-00000000000b', private.national_id_hmac('000000026'),
   private.pii_encrypt('{"firstName":"Zz-Bfirst","lastName":"Zz-Blast","cellNumber":"050-111-2222"}'), now(), null),
  ('c6100000-0000-4000-8000-00000000000d', private.national_id_hmac('000000042'),
   private.pii_encrypt('{"firstName":"Zz-D","cellNumber":"0507770000"}'), now(), null),
  ('c6100000-0000-4000-8000-00000000000e', private.national_id_hmac('000000059'),
   private.pii_encrypt('{"firstName":"Zz-E","cellNumber":"031234567"}'), now(), null),
  ('c6100000-0000-4000-8000-00000000000f', private.national_id_hmac('000000075'),
   private.pii_encrypt('{"firstName":"Zz-F","cellNumber":"0508880000"}'), now(), now());

update ops.config set value = 'true' where key = 'client_area_enabled';
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;
select set_config('t.a', api.client_login_start('000000018', null, '203.0.113.21', null)::text, true);
select set_config('t.b', api.client_login_start('000000026', null, '203.0.113.22', null)::text, true);
select set_config('t.c', api.client_login_start('000000034', null, '203.0.113.23', null)::text, true);
select set_config('t.d', api.client_login_start('000000042', null, '203.0.113.24', null)::text, true);
select set_config('t.e', api.client_login_start('000000059', null, '203.0.113.25', null)::text, true);
select set_config('t.f', api.client_login_start('000000075', null, '203.0.113.26', null)::text, true);
select set_config('t.n', api.client_login_start('000000067', null, '203.0.113.27', null)::text, true);
select set_config('t.b2', api.client_login_start('000000026', null, '203.0.113.28', null)::text, true);
select throws_ok($$select api.client_login_start('12', null, '203.0.113.29', null)$$, 'PT400', 'invalid_input:national_id', 'by id: the id is still checked');
reset role;

-- ---------------------------------------------------------------- the answer: same shape, no digit of the mobile
select is((select array_agg(k order by k) from jsonb_object_keys(current_setting('t.a')::jsonb) k),
          (select array_agg(k order by k) from jsonb_object_keys(current_setting('t.n')::jsonb) k), 'hit and miss: the same keys');
select ok(current_setting('t.a')::jsonb -> 'phone_tail' = 'null'::jsonb and current_setting('t.n')::jsonb -> 'phone_tail' = 'null'::jsonb,
          'no tail of the mobile, hit or miss');
select is(current_setting('t.a')::jsonb ->> 'matched', 'true', 'A: matched');
select is(current_setting('t.a')::jsonb ->> 'phone', '0507654321', 'A: the newest Surense mobile wins over the import');
select is(current_setting('t.b')::jsonb ->> 'matched', 'true', 'B (Surense only): matched');
select is(current_setting('t.b')::jsonb ->> 'phone', '0501112222', 'B: the Surense mobile, as local digits');
select is(current_setting('t.c')::jsonb ->> 'phone', '0503334444', 'C (import only): the import mobile');
select is(current_setting('t.d')::jsonb ->> 'matched', 'false', 'D: an inactive import row closes the id');
select ok(current_setting('t.d')::jsonb -> 'phone' = 'null'::jsonb, 'D: no mobile goes back');
select is(current_setting('t.e')::jsonb ->> 'matched', 'false', 'E: no mobile in Surense: no match');
select is(current_setting('t.f')::jsonb ->> 'matched', 'false', 'F: a Surense tombstone does not count');
select is(current_setting('t.n')::jsonb ->> 'matched', 'false', 'unknown id: no match');

-- ---------------------------------------------------------------- the anchor row of a Surense-only client
select is((select count(*)::int from crm.customers where national_id_hmac = private.national_id_hmac('000000026')), 1,
          'B: one crm.customers row, also after a second start');
select is((select first_name || ' ' || last_name || ' ' || mobile_phone || ' ' || status from crm.customers
            where national_id_hmac = private.national_id_hmac('000000026')), 'Zz-Bfirst Zz-Blast 0501112222 active', 'B: names and mobile from the mirror');
select is((select private.pii_decrypt(national_id_enc) from crm.customers where national_id_hmac = private.national_id_hmac('000000026')),
          '000000026', 'B: the id stored encrypted');
select is((select count(*)::int from crm.customers where national_id_hmac in
            (private.national_id_hmac('000000059'), private.national_id_hmac('000000075'), private.national_id_hmac('000000067'))), 0,
          'no row for a miss');
select is((select mobile_phone from crm.customers where id = 'c6000000-0000-4000-8000-00000000000a'), '0501234567', 'A: the import row is not rewritten');

-- ---------------------------------------------------------------- the challenge rows
select is((select count(*)::int from crm.client_login_challenges where matched and customer_id is null), 0, 'every hit has its customer');
select is((select count(*)::int from crm.client_login_challenges where not matched and (phone_enc is not null or phone_tail <> '00' or customer_id is not null)), 0,
          'a miss stores no mobile and no customer');
select is((select count(*)::int from crm.client_login_challenges c join crm.customers k on k.id = c.customer_id
            where c.id = (current_setting('t.a')::jsonb ->> 'challenge_id')::uuid and k.id = 'c6000000-0000-4000-8000-00000000000a'), 1,
          'A: the challenge points at the import row');

-- ---------------------------------------------------------------- the rest of the flow is unchanged
set local role service_role;
select is((api.client_login_challenge_use((current_setting('t.b')::jsonb ->> 'challenge_id')::uuid)) ->> 'phone', '0501112222',
          'B: the challenge yields the Surense mobile for the provider check');
select is((api.client_login_verify((current_setting('t.b')::jsonb ->> 'challenge_id')::uuid, extensions.digest('by-id-token-b', 'sha256'),
            '203.0.113.22', 'ua')) -> 'client' ->> 'first_name', 'Zz-Bfirst', 'B: verified, a session for the new anchor row');
select is(api.client_session_get(extensions.digest('by-id-token-b', 'sha256')) -> 'client' ->> 'first_name', 'Zz-Bfirst', 'B: the session reads');
select is(api.client_login_start('000000034', '0503334444', '203.0.113.30', null) ->> 'phone_tail', '44', 'id + mobile path: unchanged');

-- ---------------------------------------------------------------- limits: the id counts across both paths
select lives_ok($$select api.client_login_start('000000034', null, '203.0.113.31', null)$$, 'C: start 3');
select lives_ok($$select api.client_login_start('000000034', null, '203.0.113.32', null)$$, 'C: start 4');
select lives_ok($$select api.client_login_start('000000034', null, '203.0.113.33', null)$$, 'C: start 5');
select throws_ok($$select api.client_login_start('000000034', null, '203.0.113.34', null)$$, 'PT429', 'rate_limited', 'C: the sixth start of an id within the hour is refused');
select lives_ok($$select api.client_login_start('000000067', null, '203.0.113.40', null)$$, 'miss: start 2');
select lives_ok($$select api.client_login_start('000000067', null, '203.0.113.41', null)$$, 'miss: start 3');
select lives_ok($$select api.client_login_start('000000067', null, '203.0.113.42', null)$$, 'miss: start 4');
select lives_ok($$select api.client_login_start('000000067', null, '203.0.113.43', null)$$, 'miss: start 5');
select throws_ok($$select api.client_login_start('000000067', null, '203.0.113.44', null)$$, 'PT429', 'rate_limited', 'a miss is limited at the same count as a hit');
reset role;

select * from finish();
rollback;
