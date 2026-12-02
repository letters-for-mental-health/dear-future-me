-- Hub v4 DB tests. Everything runs in one DO block and is rolled back by a final exception:
-- success = error message starting 'HUB_TESTS_PASSED'. Any other message is the failing assertion.
-- Run: supabase db query --linked -f supabase/tests/hub_v4.sql   (from a linked folder)
do $$
declare
  a public.hub_items; b public.hub_items; c public.hub_items; r jsonb; n int; ok boolean; msg text; q record;
  mail jsonb := '{"to":["x@example.org"],"subject":"Hi","html":"<p>Hello</p>","to_label":"Org"}';
  steps int := 0;
  procedure_dummy int;
begin
  -- helper pattern: expect(error text) via nested blocks
  -- 1 anon cannot read, 2 anon cannot call
  set local role anon;
  begin perform 1 from public.hub_items limit 1; raise exception 'FAIL anon select worked'; exception when insufficient_privilege then steps := steps + 1; end;
  begin perform public.hub_counts(); raise exception 'FAIL anon rpc worked'; exception when insufficient_privilege then steps := steps + 1; end;
  reset role;
  set local role authenticated;
  begin perform 1 from public.hub_state limit 1; raise exception 'FAIL authenticated select worked'; exception when insufficient_privilege then steps := steps + 1; end;
  reset role;

  -- 3 personal account rejected; email without account rejected
  begin insert into public.hub_items (kind, title, account, payload) values ('email_send','t','personal', mail); raise exception 'FAIL personal'; exception when check_violation then steps := steps + 1; end;
  begin insert into public.hub_items (kind, title, payload) values ('email_send','t', mail); raise exception 'FAIL no account'; exception when check_violation then steps := steps + 1; end;
  -- 4 secret-looking payload / letter key rejected, but ordinary "risk-assessment" text passes
  begin insert into public.hub_items (kind, title, account, payload) values ('email_send','t','external', mail || '{"html":"key sk-abcdefghijklmnopqrstuvwxyz"}'); raise exception 'FAIL secret'; exception when others then
    if sqlerrm <> 'secret_in_payload' then raise; end if; steps := steps + 1; end;
  begin insert into public.hub_items (kind, title, account, payload) values ('email_send','t','external', mail || '{"letter_text":"x"}'); raise exception 'FAIL letter'; exception when others then
    if sqlerrm <> 'letter_text_forbidden' then raise; end if; steps := steps + 1; end;
  insert into public.hub_items (kind, title, account, payload) values ('email_send','risk-assessment-framework-document-ok','external', mail || '{"html":"<p>risk-assessment-framework-document</p>"}');
  -- direct approved insert refused
  begin insert into public.hub_items (kind, title, account, payload, status) values ('email_send','t','external', mail, 'approved'); raise exception 'FAIL direct approved'; exception when others then
    if sqlerrm <> 'forbidden' then raise; end if; steps := steps + 1; end;

  -- 5 approve: wrong hash, wrong rev, non-nik, double approve
  insert into public.hub_items (kind, title, account, payload, batch, ref) values ('email_send','A','external', mail, 't', 'a') returning * into a;
  begin perform public.hub_approve(a.id, a.rev, repeat('0', 64), 'nik'); raise exception 'FAIL wrong hash'; exception when others then if sqlerrm <> 'hash_mismatch' then raise; end if; steps := steps + 1; end;
  begin perform public.hub_approve(a.id, 99, a.payload_hash, 'nik'); raise exception 'FAIL wrong rev'; exception when others then if sqlerrm <> 'stale_rev' then raise; end if; steps := steps + 1; end;
  begin perform public.hub_approve(a.id, a.rev, a.payload_hash, 'team'); raise exception 'FAIL non-nik'; exception when others then if sqlerrm <> 'forbidden' then raise; end if; steps := steps + 1; end;
  b := public.hub_approve(a.id, a.rev, a.payload_hash, 'nik');
  assert b.status = 'approved' and b.approved_hash = b.payload_hash, 'approve result';
  begin perform public.hub_approve(a.id, a.rev, a.payload_hash, 'nik'); raise exception 'FAIL double approve'; exception when others then if sqlerrm <> 'not_pending' then raise; end if; steps := steps + 1; end;
  -- approved payload frozen even for service writes
  begin update public.hub_items set payload = payload || '{"subject":"Changed"}' where id = a.id; raise exception 'FAIL frozen'; exception when others then if sqlerrm <> 'immutable' then raise; end if; steps := steps + 1; end;

  -- 6 claim: scheduled in future is skipped; claim once, second claim empty
  select count(*) into n from public.hub_claim(array['email_send'], 40);
  assert n = 1, 'first claim returns 1, got ' || n;
  select count(*) into n from public.hub_claim(array['email_send'], 40);
  assert n = 0, 'second claim returns 0, got ' || n;
  steps := steps + 2;
  -- finish
  c := public.hub_finish(a.id, true, '{"gmail_message_id":"m1"}', null);
  assert c.status = 'done' and c.result->>'gmail_message_id' = 'm1', 'finish';
  begin perform public.hub_finish(a.id, true); raise exception 'FAIL refinish'; exception when others then if sqlerrm <> 'not_pending' then raise; end if; steps := steps + 1; end;

  -- 7 edit voids approval and bumps rev; hash changes; stale approve fails
  insert into public.hub_items (kind, title, account, payload, batch, ref) values ('email_send','B','internal', mail, 't', 'b') returning * into a;
  b := public.hub_approve(a.id, a.rev, a.payload_hash, 'nik');
  c := public.hub_edit(a.id, '{"html":"<p>New</p>"}', null, 'nik');
  assert c.status = 'pending' and c.rev = a.rev + 1 and c.approved_hash is null and c.payload_hash <> a.payload_hash, 'edit voids approval';
  assert c.payload->>'subject' = 'Hi' and c.payload->>'html' = '<p>New</p>', 'edit merges payload';
  begin perform public.hub_approve(a.id, a.rev, a.payload_hash, 'nik'); raise exception 'FAIL stale approve'; exception when others then if sqlerrm <> 'stale_rev' then raise; end if; steps := steps + 1; end;
  select count(*) into n from public.hub_claim(array['email_send'], 40);
  assert n = 0, 'edited item must not be claimable';
  -- edit while approved then tamper: forge approval hash mismatch is failed by claim
  b := public.hub_approve(a.id, c.rev, c.payload_hash, 'nik');
  perform set_config('hub.editing', '1', true);
  update public.hub_items set payload = payload || '{"html":"<p>Sneaky</p>"}' where id = a.id;   -- bypasses rev bump, hash recomputed by trigger
  perform set_config('hub.editing', '0', true);
  select count(*) into n from public.hub_claim(array['email_send'], 40);
  assert n = 0, 'tampered item must not be claimed';
  assert (select status from public.hub_items where id = a.id) = 'failed' and (select error from public.hub_items where id = a.id) = 'hash mismatch', 'tamper fails closed';
  steps := steps + 3;

  -- 8 approve_many with one bad hash + needs_eyes skip + cancel before claim
  insert into public.hub_items (kind, title, account, payload, batch, ref) values ('email_send','C1','external', mail, 't', 'c1') returning * into a;
  insert into public.hub_items (kind, title, account, payload, batch, ref) values ('email_send','C2','external', mail, 't', 'c2') returning * into b;
  insert into public.hub_items (kind, title, account, payload, batch, ref, flags) values ('email_send','C3','external', mail, 't', 'c3', '{needs_eyes}') returning * into c;
  r := public.hub_approve_many(array[a.id, b.id, c.id], array[a.payload_hash, repeat('0',64), c.payload_hash], 'nik');
  assert (r->0->>'ok')::boolean and not (r->1->>'ok')::boolean and r->1->>'error' = 'hash_mismatch' and r->2->>'error' = 'needs_eyes', 'approve_many ' || r::text;
  r := public.hub_approve_many(array[c.id], array[c.payload_hash], 'nik', array[c.id]);
  assert (r->0->>'ok')::boolean, 'force overrides needs_eyes';
  perform public.hub_cancel(a.id, 'nik');
  select count(*) into n from public.hub_claim(array['email_send'], 40);
  assert n = 1, 'only c3 claimable after cancel, got ' || n;
  steps := steps + 3;

  -- 9 sweep: stuck executing -> unknown
  update public.hub_items set claimed_at = now() - interval '11 minutes' where id = c.id;
  n := public.hub_sweep();
  assert n = 1, 'sweep count ' || n;
  assert (select status from public.hub_items where id = c.id) = 'unknown', 'sweep status';
  steps := steps + 1;

  -- 10 decisions + asks
  insert into public.hub_items (kind, title, payload) values ('decision','Q?','{"options":[{"id":"a","label":"A"},{"id":"b","label":"B"}]}') returning * into a;
  begin perform public.hub_answer(a.id, '{"option":"zzz"}', 'nik'); raise exception 'FAIL bad option'; exception when others then if sqlerrm <> 'bad_request' then raise; end if; end;
  b := public.hub_answer(a.id, '{"option":"a"}', 'nik');
  assert b.status = 'answered', 'answered';
  b := public.hub_ask('what is up', 'nik');
  assert b.status = 'queued', 'ask queued';
  select count(*) into n from public.hub_asks();
  assert n = 1, 'asks marks seen';
  c := public.hub_finish(b.id, true, '{"reply":"ok"}');
  assert c.status = 'answered' and c.answer->>'reply' = 'ok', 'ask answered';
  steps := steps + 4;

  -- 11 import is idempotent and never touches approved rows; merge is pre-approved
  r := public.hub_import('[{"kind":"email_send","batch":"imp","ref":"1","title":"I1","account":"external","payload":{"to":["x@example.org"],"subject":"S","html":"<p>1</p>"}}]');
  assert (r->>'inserted')::int = 1, 'import insert';
  r := public.hub_import('[{"kind":"email_send","batch":"imp","ref":"1","title":"I1b","account":"external","payload":{"to":["x@example.org"],"subject":"S","html":"<p>2</p>"}}]');
  assert (r->>'updated')::int = 1 and (select rev from public.hub_items where batch='imp') = 2, 'import update bumps rev';
  select * into a from public.hub_items where batch = 'imp';
  perform public.hub_approve(a.id, a.rev, a.payload_hash, 'nik');
  r := public.hub_import('[{"kind":"email_send","batch":"imp","ref":"1","title":"I1c","account":"external","payload":{"to":["x@example.org"],"subject":"S","html":"<p>3</p>"}}]');
  assert (r->>'skipped')::int = 1 and (select payload->>'html' from public.hub_items where batch='imp') = '<p>2</p>', 'import skips approved';
  a := public.hub_merge('owner/name', 31, 'abc1234', 'nik');
  assert a.status = 'approved' and a.kind = 'pr_merge', 'merge pre-approved';
  steps := steps + 4;

  -- 12 retention purge
  insert into public.hub_items (kind, title, account, payload, batch, ref, status, finished_at)
    values ('email_send','old','external', mail, 'ret', '1', 'pending', null) returning * into a;
  perform set_config('hub.approving','1',true);
  update public.hub_items set status = 'approved', approved_hash = payload_hash, approved_rev = rev where id = a.id;
  perform set_config('hub.approving','0',true);
  update public.hub_items set status = 'done', finished_at = now() - interval '31 days' where id = a.id;
  perform public.hub_import('[]');
  assert (select payload->>'html' from public.hub_items where id = a.id) = '[purged]' and (select payload->'to' from public.hub_items where id = a.id) = '[]'::jsonb, 'purge';
  steps := steps + 1;

  -- 13 state / agents / events
  perform public.hub_state_set('counts', '{"letters":11}');
  begin perform public.hub_state_set('counts', '{"k":"ghp_abcdefghijklmnopqrstuvwxyz0123"}'); raise exception 'FAIL state secret'; exception when others then if sqlerrm <> 'secret_in_payload' then raise; end if; end;
  perform public.hub_agent_set('t1', 'Test', 'running'); perform public.hub_agent_set('t1', 'Test', 'done', null, now(), '/x.md', 'ok');
  assert (select status from public.hub_agents where id = 't1') = 'done', 'agent upsert';
  begin delete from public.hub_events; raise exception 'FAIL events deletable'; exception when others then if sqlerrm not like '%append-only%' then raise; end if; end;
  steps := steps + 3;

  raise exception 'HUB_TESTS_PASSED % checks', steps;
end $$;
