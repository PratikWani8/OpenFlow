-- Disposable database only.
begin;
insert into auth.users(id) values ('f0200000-0000-4000-8000-000000000001'), ('f0200000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'f0200000-0000-4000-8000-000000000001', true);
do $$
declare
  me uuid := auth.uid();
  other uuid := 'f0200000-0000-4000-8000-000000000002';
  today date := (statement_timestamp() at time zone 'UTC')::date;
  days integer;
begin
  if has_function_privilege('anon','public.record_practice_quiz(uuid,text,integer,boolean)','EXECUTE')
    or has_table_privilege('anon','public.practice_reviews','SELECT,INSERT,UPDATE,DELETE') then
    raise exception 'guest access'; end if;
  if public.record_practice_quiz(me,'first',2,true) is not null then raise exception 'first correct'; end if;
  if public.record_practice_quiz(me,'quiz',0,false) is distinct from today+1 then raise exception 'miss'; end if;
  delete from public.practice_answers where exercise_id='quiz';
  if public.record_practice_quiz(me,'quiz',2,true) is distinct from today+1 then raise exception 'early'; end if;
  foreach days in array array[3,7,21,45,45] loop
    update public.practice_reviews set due_date=today-1 where exercise_id='quiz';
    if public.record_practice_quiz(me,'quiz',2,true) is distinct from today+days then raise exception 'interval %',days; end if;
    if public.record_practice_quiz(me,'quiz',2,true) is distinct from today+days then raise exception 'duplicate'; end if;
  end loop;
  update public.practice_reviews set due_date=today where exercise_id='quiz';
  perform public.record_practice_quiz(me,'quiz',1,false);
  if not exists(select from public.practice_reviews where streak=0 and due_date=today+1 and exercise_id='quiz')
    or not exists(select from public.practice_answers where exercise_id='quiz' and answer='1'::jsonb)
    or not exists(select from public.achievement_evidence where exercise_id='quiz' and first_choice=0)
    then raise exception 'reset or existing progress broken'; end if;
  begin
    perform public.record_practice_quiz(other,'quiz',1,false);
    raise exception 'forged owner';
  exception when insufficient_privilege then null; end;
  begin
    update public.practice_reviews set learner_id=other;
    raise exception 'owner reassignment';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',other::text,true);
  if exists(select from public.practice_reviews) then raise exception 'cross user read'; end if;
  update public.practice_reviews set streak=4;
  if found then raise exception 'cross user update'; end if;
  perform public.record_practice_quiz(other,'quiz',0,false);
end $$;
rollback;
