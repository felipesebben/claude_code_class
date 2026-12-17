-- Quiz Claude Code: schema, security and RPC functions (PRD 11.4, 11.5).
--
-- Security model:
--   * RLS is on in every table with NO policies, and table privileges are revoked from
--     anon/authenticated: the browser can never read or write a table directly.
--   * Everything goes through `security definer` functions with `set search_path = ''`.
--     They check auth.uid() and ownership. Only `authenticated` may execute them
--     (anonymous sessions use that role); execute is revoked from public and anon.
--   * Correct answers and explanations only leave the server after the person answers.
--   * The seed script uses the secret (service_role) key, which bypasses RLS.
--
-- User-facing errors are raised with the default SQLSTATE P0001 and a PT-BR message;
-- the client shows those messages as-is and a generic one for any other error.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.questions (
  id          text primary key,
  level       text not null check (level in ('beginner', 'intermediate', 'advanced')),
  topic       text not null check (topic in ('fundamentals', 'daily-use', 'extensibility', 'automation')),
  statement   text not null,
  answer      boolean not null,
  explanation text not null,
  source_url  text not null,
  verified_at date not null,
  active      boolean not null default true,
  updated_at  timestamptz not null default now()
);

create table public.rounds (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  mode         text not null check (mode in ('beginner', 'intermediate', 'advanced', 'mixed')),
  question_ids text[] not null,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz,
  score        smallint check (score between 0 and 10)
);

create table public.answers (
  round_id    uuid not null references public.rounds (id) on delete cascade,
  question_id text not null references public.questions (id),
  user_answer boolean not null,
  is_correct  boolean not null,
  answered_at timestamptz not null default now(),
  primary key (round_id, question_id)
);

create table public.leaderboard (
  user_id     uuid not null references auth.users (id) on delete cascade,
  mode        text not null check (mode in ('beginner', 'intermediate', 'advanced', 'mixed')),
  nickname    text not null check (char_length(nickname) between 3 and 20),
  best_score  smallint not null check (best_score between 0 and 10),
  round_id    uuid not null references public.rounds (id) on delete cascade,
  achieved_at timestamptz not null,
  primary key (user_id, mode)
);

create index rounds_user_finished_idx on public.rounds (user_id, finished_at desc);
create index rounds_user_mode_started_idx on public.rounds (user_id, mode, started_at desc);
create index leaderboard_mode_rank_idx on public.leaderboard (mode, best_score desc, achieved_at asc);
create index answers_question_idx on public.answers (question_id);

alter table public.questions enable row level security;
alter table public.rounds enable row level security;
alter table public.answers enable row level security;
alter table public.leaderboard enable row level security;

-- Supabase's default privileges grant everything in `public` to anon and authenticated.
-- RLS without policies already blocks reads and writes; revoking as well also covers
-- statements RLS does not govern (such as TRUNCATE) and makes the intent explicit.
revoke all on public.questions, public.rounds, public.answers, public.leaderboard
  from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Private schema: helpers and the author's statistics view (not exposed by the API)
-- ---------------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Summary of a round with answers and explanations. Callers check ownership first.
create function private.round_summary(p_round_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'round_id', r.id,
    'mode', r.mode,
    'score', r.score,
    'finished_at', r.finished_at,
    'items', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', q.id,
          'level', q.level,
          'topic', q.topic,
          'statement', q.statement,
          'user_answer', a.user_answer,
          'correct', a.is_correct,
          'answer', q.answer,
          'explanation', q.explanation,
          'source_url', q.source_url
        )
        order by t.ord
      )
      from unnest(r.question_ids) with ordinality as t (question_id, ord)
      join public.questions q on q.id = t.question_id
      join public.answers a on a.round_id = r.id and a.question_id = t.question_id
    ), '[]'::jsonb)
  )
  from public.rounds r
  where r.id = p_round_id
$$;

-- Same rules as src/domain/nickname.ts (PRD 7.2). Returns the normalized nickname or
-- raises. The blocklist must match BLOCKED_WORDS there (a Vitest test checks it).
create function private.validate_nickname(p_nickname text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_value text := regexp_replace(btrim(coalesce(p_nickname, '')), '\s+', ' ', 'g');
  v_key   text;
  v_word  text;
begin
  if char_length(v_value) < 3 or char_length(v_value) > 20 then
    raise exception 'O apelido precisa ter de 3 a 20 caracteres.';
  end if;
  -- [[:alnum:]] depends on the database locale, so Latin accented letters are also
  -- listed explicitly (Latin-1 Supplement and Latin Extended-A).
  if v_value !~ '^[[:alnum:]À-ÖØ-öø-ÿĀ-ž _-]+$' then
    raise exception 'Use só letras, números, espaço, _ e -.';
  end if;
  v_key := regexp_replace(
    translate(
      lower(v_value),
      'àáâãäåāăąçćčďèéêëēĕėęěìíîïīĭįıñńňòóôõöøōŏőŕřśšťùúûüũūŭůűųýÿźżž',
      'aaaaaaaaacccdeeeeeeeeeiiiiiiiinnnooooooooorrsstuuuuuuuuuuyyzzz'
    ),
    '[^a-z0-9]', '', 'g'
  );
  foreach v_word in array array[
    'admin', 'anthropic', 'buceta', 'caralho', 'fuck', 'merda',
    'moderador', 'nazi', 'porra', 'puta', 'shit', 'viado'
  ] loop
    if position(v_word in v_key) > 0 then
      raise exception 'Esse apelido não é permitido. Escolha outro.';
    end if;
  end loop;
  return v_value;
end;
$$;

-- Percentage of correct answers per question (PRD RF-13). Only the project owner reads
-- it, from the dashboard's SQL Editor. security_invoker makes it obey the caller's
-- rights instead of the view owner's, so it can never leak through the API.
create view private.question_stats
with (security_invoker = true) as
select
  q.id,
  q.level,
  q.topic,
  q.active,
  count(a.question_id) as answers,
  round(100.0 * avg(a.is_correct::int), 1) as pct_correct
from public.questions q
left join public.answers a on a.question_id = q.id
group by q.id, q.level, q.topic, q.active;

revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- RPC functions (the only API the front-end uses)
-- ---------------------------------------------------------------------------

-- Draws a round for a mode (PRD 7.3): active questions only, no duplicates, random
-- order; avoids the questions of the person's last round in the same mode when there
-- are enough others (PRD RF-16). Never returns the answer or the explanation.
create function public.start_round(p_mode text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_last      text[];
  v_ids       text[] := '{}';
  v_level     text;
  v_needed    int;
  v_available int;
  v_round_id  uuid;
begin
  if v_uid is null then
    raise exception 'Sessão inválida. Recarregue a página.';
  end if;
  if p_mode is null or p_mode not in ('beginner', 'intermediate', 'advanced', 'mixed') then
    raise exception 'Modo de jogo inválido.';
  end if;
  -- P1 rate limit: at most 30 rounds per hour per person.
  if (select count(*) from public.rounds
      where user_id = v_uid and started_at > now() - interval '1 hour') >= 30 then
    raise exception 'Muitas rodadas em pouco tempo. Espere alguns minutos e tente de novo.';
  end if;

  select r.question_ids into v_last
  from public.rounds r
  where r.user_id = v_uid and r.mode = p_mode
  order by r.started_at desc
  limit 1;
  v_last := coalesce(v_last, '{}');

  for v_level, v_needed in
    select d.level, d.needed
    from (values
      ('beginner',     'beginner',     10),
      ('intermediate', 'intermediate', 10),
      ('advanced',     'advanced',     10),
      ('mixed',        'beginner',      3),
      ('mixed',        'intermediate',  4),
      ('mixed',        'advanced',      3)
    ) as d (mode, level, needed)
    where d.mode = p_mode
  loop
    select count(*) into v_available
    from public.questions q
    where q.active and q.level = v_level;
    if v_available < v_needed then
      raise exception 'Não há perguntas suficientes para este modo agora.';
    end if;
    v_ids := v_ids || array(
      select q.id
      from public.questions q
      where q.active and q.level = v_level
      order by (q.id = any (v_last)), random()
      limit v_needed
    );
  end loop;

  v_ids := array(select x from unnest(v_ids) as x order by random());

  insert into public.rounds (user_id, mode, question_ids)
  values (v_uid, p_mode, v_ids)
  returning id into v_round_id;

  return jsonb_build_object(
    'round_id', v_round_id,
    'questions', (
      select jsonb_agg(
        jsonb_build_object('id', q.id, 'level', q.level, 'topic', q.topic, 'statement', q.statement)
        order by t.ord
      )
      from unnest(v_ids) with ordinality as t (question_id, ord)
      join public.questions q on q.id = t.question_id
    )
  );
end;
$$;

-- Records one answer and returns its feedback. Idempotent: if the question was already
-- answered, nothing changes and the feedback of the first answer comes back.
create function public.submit_answer(p_round_id uuid, p_question_id text, p_answer boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_round    public.rounds;
  v_question public.questions;
  v_answer   boolean;
  v_correct  boolean;
begin
  if v_uid is null then
    raise exception 'Sessão inválida. Recarregue a página.';
  end if;

  -- Lock the round so concurrent calls for it run one after the other.
  select * into v_round
  from public.rounds r
  where r.id = p_round_id and r.user_id = v_uid
  for update;
  if not found then
    raise exception 'Rodada não encontrada.';
  end if;
  if not (p_question_id = any (v_round.question_ids)) then
    raise exception 'Esta pergunta não faz parte da rodada.';
  end if;

  select * into v_question from public.questions q where q.id = p_question_id;
  if not found then
    raise exception 'Esta pergunta não está mais disponível.';
  end if;

  select a.user_answer, a.is_correct into v_answer, v_correct
  from public.answers a
  where a.round_id = p_round_id and a.question_id = p_question_id;

  if not found then
    if v_round.finished_at is not null then
      raise exception 'Esta rodada já foi finalizada.';
    end if;
    if p_answer is null then
      raise exception 'Resposta inválida.';
    end if;
    v_answer := p_answer;
    v_correct := p_answer = v_question.answer;
    insert into public.answers (round_id, question_id, user_answer, is_correct)
    values (p_round_id, p_question_id, v_answer, v_correct);
  end if;

  return jsonb_build_object(
    'correct', v_correct,
    'answer', v_question.answer,
    'explanation', v_question.explanation,
    'source_url', v_question.source_url
  );
end;
$$;

-- Scores the round once every question has an answer. Idempotent.
create function public.finish_round(p_round_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_round public.rounds;
begin
  if v_uid is null then
    raise exception 'Sessão inválida. Recarregue a página.';
  end if;

  select * into v_round
  from public.rounds r
  where r.id = p_round_id and r.user_id = v_uid
  for update;
  if not found then
    raise exception 'Rodada não encontrada.';
  end if;

  if v_round.finished_at is null then
    if exists (
      select 1
      from unnest(v_round.question_ids) as t (question_id)
      where not exists (
        select 1 from public.answers a
        where a.round_id = v_round.id and a.question_id = t.question_id
      )
    ) then
      raise exception 'Responda todas as perguntas antes de finalizar.';
    end if;

    update public.rounds r
    set
      score = (select count(*) from public.answers a where a.round_id = r.id and a.is_correct),
      finished_at = now()
    where r.id = v_round.id;
  end if;

  return private.round_summary(v_round.id);
end;
$$;

-- Summary of one of the person's finished rounds.
create function public.get_round(p_round_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_round public.rounds;
begin
  if v_uid is null then
    raise exception 'Sessão inválida. Recarregue a página.';
  end if;

  select * into v_round
  from public.rounds r
  where r.id = p_round_id and r.user_id = v_uid;
  if not found then
    raise exception 'Rodada não encontrada.';
  end if;
  if v_round.finished_at is null then
    raise exception 'Esta rodada ainda não foi finalizada.';
  end if;

  return private.round_summary(v_round.id);
end;
$$;

-- The person's finished rounds, most recent first.
create function public.get_history(p_limit int default 20)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Sessão inválida. Recarregue a página.';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'round_id', h.id,
        'mode', h.mode,
        'score', h.score,
        'finished_at', h.finished_at
      )
      order by h.finished_at desc
    )
    from (
      select r.id, r.mode, r.score, r.finished_at
      from public.rounds r
      where r.user_id = v_uid and r.finished_at is not null
      order by r.finished_at desc
      limit least(greatest(coalesce(p_limit, 20), 1), 100)
    ) as h
  ), '[]'::jsonb);
end;
$$;

-- Publishes a finished round to the leaderboard. One entry per person and mode; it is
-- only replaced by a higher score.
create function public.publish_score(p_round_id uuid, p_nickname text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_nickname text;
  v_round    public.rounds;
  v_best     smallint;
begin
  if v_uid is null then
    raise exception 'Sessão inválida. Recarregue a página.';
  end if;

  v_nickname := private.validate_nickname(p_nickname);

  select * into v_round
  from public.rounds r
  where r.id = p_round_id and r.user_id = v_uid;
  if not found then
    raise exception 'Rodada não encontrada.';
  end if;
  if v_round.finished_at is null then
    raise exception 'Só dá para publicar uma rodada finalizada.';
  end if;

  select l.best_score into v_best
  from public.leaderboard l
  where l.user_id = v_uid and l.mode = v_round.mode
  for update;
  if found and v_best >= v_round.score then
    return jsonb_build_object('updated', false, 'best_score', v_best);
  end if;

  insert into public.leaderboard (user_id, mode, nickname, best_score, round_id, achieved_at)
  values (v_uid, v_round.mode, v_nickname, v_round.score, v_round.id, v_round.finished_at)
  on conflict (user_id, mode) do update
  set
    nickname = excluded.nickname,
    best_score = excluded.best_score,
    round_id = excluded.round_id,
    achieved_at = excluded.achieved_at
  where public.leaderboard.best_score < excluded.best_score;

  return jsonb_build_object('updated', true, 'best_score', v_round.score);
end;
$$;

-- Top N of a mode. Never exposes user_id: `is_me` says which entry is the caller's.
create function public.get_leaderboard(p_mode text, p_limit int default 20)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Sessão inválida. Recarregue a página.';
  end if;
  if p_mode is null or p_mode not in ('beginner', 'intermediate', 'advanced', 'mixed') then
    raise exception 'Modo de jogo inválido.';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'position', t.pos,
        'nickname', t.nickname,
        'score', t.best_score,
        'achieved_at', t.achieved_at,
        'is_me', t.user_id = v_uid
      )
      order by t.pos
    )
    from (
      select
        l.user_id,
        l.nickname,
        l.best_score,
        l.achieved_at,
        row_number() over (order by l.best_score desc, l.achieved_at asc) as pos
      from public.leaderboard l
      where l.mode = p_mode
      order by pos
      limit least(greatest(coalesce(p_limit, 20), 1), 100)
    ) as t
  ), '[]'::jsonb);
end;
$$;

-- Supabase's default privileges grant execute on new functions to anon as well, so
-- revoking from public alone is not enough.
revoke all on function
  public.start_round(text),
  public.submit_answer(uuid, text, boolean),
  public.finish_round(uuid),
  public.get_round(uuid),
  public.get_history(int),
  public.publish_score(uuid, text),
  public.get_leaderboard(text, int)
from public, anon;

grant execute on function
  public.start_round(text),
  public.submit_answer(uuid, text, boolean),
  public.finish_round(uuid),
  public.get_round(uuid),
  public.get_history(int),
  public.publish_score(uuid, text),
  public.get_leaderboard(text, int)
to authenticated;
