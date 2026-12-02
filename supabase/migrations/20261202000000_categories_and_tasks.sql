-- App A (Rocket migration test): the two tables this Next.js + Supabase app uses.
-- Run once, in the SQL Editor of the Supabase project the app points to.

-- 1. categories: a shared list that anyone can read. Seeded below.
create table if not exists public.categories (
  id bigint generated always as identity primary key,
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

create policy "Categories are readable by everyone"
  on public.categories for select
  to anon, authenticated
  using (true);

grant select on public.categories to anon, authenticated;

insert into public.categories (name)
values ('Work'), ('Personal'), ('Errands')
on conflict (name) do nothing;

-- 2. tasks: each signed-in user reads and changes only their own tasks.
create table if not exists public.tasks (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id bigint references public.categories (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists tasks_user_id_idx on public.tasks (user_id);
create index if not exists tasks_category_id_idx on public.tasks (category_id);

alter table public.tasks enable row level security;

create policy "Users read their own tasks"
  on public.tasks for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users add their own tasks"
  on public.tasks for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users update their own tasks"
  on public.tasks for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users delete their own tasks"
  on public.tasks for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.tasks to authenticated;
