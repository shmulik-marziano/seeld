-- Client-area login by national id alone (owner, 2026-11-29): the client types the id and nothing else; the one-time
-- code goes to the mobile WE hold for that id.
--   * Source of the mobile: the Surense mirror first (the live CRM: the most recently modified row of that id with an
--     Israeli mobile in cellNumber), else crm.customers (the November import). A row of crm.customers marked
--     'inactive' keeps that id out whatever Surense holds.
--   * A Surense client without a crm.customers row gets one at this start (names + mobile from the mirror, the id
--     encrypted), so the session anchor of the client area stays crm.customers. The row holds nothing the mirror does
--     not already hold, and it is created only for an id that is ours with a mobile.
--   * Anti-enumeration: the same statements and the same answer for a hit and a miss, and the answer carries NO digit of
--     the mobile (phone_tail null): typing someone's id must not tell whether that person is ours.
--   * Limits: per client address 10/hour (shared with the id + mobile path), per id 5/hour (shared) and 10/day (new).
-- The id + mobile path (p_phone not null) is unchanged; the signature of api.client_login_start is unchanged.

-- the start of a login by id alone (called by api.client_login_start when p_phone is null; never by an API role)
create or replace function private.client_login_start_by_id(p_national_id text, p_ip text, p_ua_hash bytea)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_hmac bytea; v_ip text; v_id uuid; v_exp timestamptz := now() + interval '10 minutes';
  v_cust uuid; v_agency uuid; v_status text; v_import_phone text;
  v_phone text; v_details jsonb; v_matched boolean;
begin
  if p_ua_hash is not null and octet_length(p_ua_hash) <> 32 then raise exception 'invalid_input:ua_hash' using errcode = 'PT400'; end if;
  v_ip := private.caller_ip(p_ip);
  v_hmac := private.national_id_hmac(p_national_id);

  if not private.check_rate_limit('client_login_ip', v_ip, 10, interval '1 hour') then raise exception 'rate_limited' using errcode = 'PT429'; end if;
  if not private.check_rate_limit('client_login_id', encode(v_hmac, 'hex'), 5, interval '1 hour') then raise exception 'rate_limited' using errcode = 'PT429'; end if;
  if not private.check_rate_limit('client_login_id_day', encode(v_hmac, 'hex'), 10, interval '1 day') then raise exception 'rate_limited' using errcode = 'PT429'; end if;

  -- the import row of this id, if any (the session anchor; 'inactive' closes the id)
  select c.id, c.agency_id, c.status, private.client_mobile_norm(c.mobile_phone)
    into v_cust, v_agency, v_status, v_import_phone
    from crm.customers c
   where c.national_id_hmac = v_hmac
   order by c.created_at limit 1;

  -- the live CRM first
  select m.phone, m.j into v_phone, v_details
    from crm.surense_customers sc
   cross join lateral (select private.pii_decrypt(sc.details_enc)::jsonb as j) d
   cross join lateral (select private.client_mobile_norm(d.j ->> 'cellNumber') as phone, d.j) m
   where sc.national_id_hmac = v_hmac and sc.deleted_at is null and m.phone ~ '^05[0-9]{8}$'
   order by sc.surense_modified_at desc nulls last, sc.synced_at desc
   limit 1;
  if v_phone is null and v_import_phone ~ '^05[0-9]{8}$' then v_phone := v_import_phone; end if;
  if coalesce(v_status, 'active') <> 'active' then v_phone := null; end if;
  v_matched := v_phone is not null;

  -- a Surense client without an import row: give it one (the session anchor)
  if v_matched and v_cust is null then
    v_agency := (select value::uuid from ops.config where key = 'default_agency_id');
    if v_agency is null then raise exception 'config_missing:default_agency_id' using errcode = '55000'; end if;
    insert into crm.customers (agency_id, first_name, last_name, mobile_phone, national_id_hmac, national_id_enc)
    values (v_agency,
            left(coalesce(nullif(btrim(v_details ->> 'firstName'), ''), 'לקוח'), 80),
            left(coalesce(nullif(btrim(v_details ->> 'lastName'), ''), '-'), 80),
            v_phone, v_hmac, private.pii_encrypt(private.national_id_norm(p_national_id)))
    on conflict (agency_id, national_id_hmac) do nothing
    returning id into v_cust;
    if v_cust is null then
      select c.id into v_cust from crm.customers c where c.agency_id = v_agency and c.national_id_hmac = v_hmac;
    end if;
  end if;
  if not v_matched then v_cust := null; v_agency := null; end if;

  insert into crm.client_login_challenges (customer_id, agency_id, national_id_hmac, phone_hmac, phone_enc, phone_tail, matched, ip_hash, expires_at)
  values (v_cust, v_agency, v_hmac,
          case when v_matched then private.phone_hmac(v_phone) else extensions.digest(v_hmac, 'sha256') end,
          case when v_matched then private.pii_encrypt(v_phone) end,
          case when v_matched then right(v_phone, 2) else '00' end,
          v_matched, extensions.digest(v_ip, 'sha256'), v_exp)
  returning id into v_id;
  perform private.audit_action('crm.client_login_challenges', v_id::text, '{}',
                               jsonb_build_object('action', 'client_login_start', 'by', 'national_id', 'matched', v_matched));
  return jsonb_build_object('challenge_id', v_id, 'phone_tail', null, 'expires_in_sec', 600,
                            'matched', v_matched, 'phone', case when v_matched then v_phone end);
end $$;
revoke all on function private.client_login_start_by_id(text, text, bytea) from public, anon, authenticated, service_role;

-- p_phone null: the login by id alone (above). Otherwise exactly as in 20261124100000.
create or replace function api.client_login_start(p_national_id text, p_phone text, p_ip text, p_ua_hash bytea)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_hmac bytea; v_phone text; v_phone_hmac bytea; v_ip text; v_id uuid; v_exp timestamptz := now() + interval '10 minutes';
  v_cust uuid; v_agency uuid; v_matched boolean;
begin
  perform private.kill_switch('client_area_enabled');
  if p_national_id is null or p_national_id !~ '^[0-9]{5,9}$' then raise exception 'invalid_input:national_id' using errcode = 'PT400'; end if;
  if p_phone is null then return private.client_login_start_by_id(p_national_id, p_ip, p_ua_hash); end if;
  v_phone := private.client_mobile_norm(p_phone);
  if v_phone is null or v_phone !~ '^05[0-9]{8}$' then raise exception 'invalid_input:phone' using errcode = 'PT400'; end if;
  if p_ua_hash is not null and octet_length(p_ua_hash) <> 32 then raise exception 'invalid_input:ua_hash' using errcode = 'PT400'; end if;
  v_ip := private.caller_ip(p_ip);
  v_hmac := private.national_id_hmac(p_national_id);
  v_phone_hmac := private.phone_hmac(v_phone);

  -- limits: per client address, per identity, per phone (hourly)
  if not private.check_rate_limit('client_login_ip', v_ip, 10, interval '1 hour') then raise exception 'rate_limited' using errcode = 'PT429'; end if;
  if not private.check_rate_limit('client_login_id', encode(v_hmac, 'hex'), 5, interval '1 hour') then raise exception 'rate_limited' using errcode = 'PT429'; end if;
  if not private.check_rate_limit('client_login_phone', encode(v_phone_hmac, 'hex'), 3, interval '1 hour') then raise exception 'rate_limited' using errcode = 'PT429'; end if;

  -- one lookup for a hit and a miss alike: the id AND the mobile must both be ours
  select c.id, c.agency_id into v_cust, v_agency
    from crm.customers c
   where c.national_id_hmac = v_hmac and c.mobile_phone = v_phone and c.status = 'active'
   order by c.created_at limit 1;
  v_matched := v_cust is not null;

  insert into crm.client_login_challenges (customer_id, agency_id, national_id_hmac, phone_hmac, phone_enc, phone_tail, matched, ip_hash, expires_at)
  values (v_cust, v_agency, v_hmac, v_phone_hmac, case when v_matched then private.pii_encrypt(v_phone) end, right(v_phone, 2), v_matched,
          extensions.digest(v_ip, 'sha256'), v_exp)
  returning id into v_id;
  perform private.audit_action('crm.client_login_challenges', v_id::text, '{}', jsonb_build_object('action', 'client_login_start', 'matched', v_matched));
  return jsonb_build_object('challenge_id', v_id, 'phone_tail', right(v_phone, 2), 'expires_in_sec', 600,
                            'matched', v_matched, 'phone', case when v_matched then v_phone end);
end $$;
