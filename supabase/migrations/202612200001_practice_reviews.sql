-- Personal practice reminders only. The client grades its public quiz catalogue.
-- Never use this table as evidence for achievements or competitive scoring.
create table public.practice_reviews (
  learner_id uuid not null references auth.users(id) on delete cascade,
  exercise_id text not null check (length(exercise_id) between 1 and 160),
  due_date date not null check (isfinite(due_date)),
  streak integer not null check (streak between 0 and 1000000),
  primary key (learner_id, exercise_id)
);
create index practice_reviews_due on public.practice_reviews (learner_id, due_date, exercise_id);
alter table public.practice_reviews enable row level security;
revoke all on public.practice_reviews from public, anon, authenticated;
grant select, insert, update on public.practice_reviews to authenticated;
create policy own_reviews on public.practice_reviews for all to authenticated
  using (learner_id = (select auth.uid()))
  with check (learner_id = (select auth.uid()));

-- Lock the answer first so concurrent submissions for one quiz serialize.
-- Retry/reset may delete an answer, never the independent review row.
create function public.record_practice_quiz(
  p_learner uuid, p_exercise text, p_choice integer, p_correct boolean
) returns date language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  today date := (statement_timestamp() at time zone 'UTC')::date;
  scheduled date;
  previous integer;
begin
  if owner_id is null or owner_id is distinct from p_learner then
    raise exception 'Account changed' using errcode = '42501';
  end if;
  if p_correct is null or p_choice is null or p_choice not between 0 and 3 then
    raise exception 'Invalid quiz choice' using errcode = '22023';
  end if;
  insert into public.practice_answers (learner_id, exercise_id, answer)
    values (owner_id, p_exercise, to_jsonb(p_choice))
    on conflict (learner_id, exercise_id) do update set answer = excluded.answer;
  select due_date, streak into scheduled, previous from public.practice_reviews
    where learner_id = owner_id and exercise_id = p_exercise for update;
  if scheduled > today or (scheduled is null and p_correct) then
    return scheduled;
  end if;
  scheduled := today + case when not p_correct then 1
    when previous = 0 then 3 when previous = 1 then 7
    when previous = 2 then 21 else 45 end;
  insert into public.practice_reviews (learner_id, exercise_id, due_date, streak)
    values (owner_id, p_exercise, scheduled,
      case when p_correct then least(previous + 1, 1000000) else 0 end)
    on conflict (learner_id, exercise_id) do update
      set due_date = excluded.due_date, streak = excluded.streak;
  return scheduled;
end $$;
revoke all on function public.record_practice_quiz(uuid,text,integer,boolean) from public, anon;
grant execute on function public.record_practice_quiz(uuid,text,integer,boolean) to authenticated;
