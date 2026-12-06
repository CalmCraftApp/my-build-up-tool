-- 注: このアプリはログイン機能がなく auth.uid() は常にNULLのため、
-- 全テーブルRLSは有効のまま「Allow all」ポリシーで全許可にしている。
-- (disable row level security はSupabase側で自動的に再有効化されることがあるため使わない)
-- 将来ログイン機能を追加する場合は、Allow allポリシーを外して
-- auth.uid() = user_id 方式のポリシーに戻すこと。
--
-- コンソリデートされたSupabaseプロジェクトを複数アプリで共有しているため、
-- テーブル名にプレフィックスを付ける代わりに、このアプリ専用の
-- my_build_up_tool スキーマにテーブルを分離している。
-- スキーマ作成後、Supabase Dashboard の
-- Project Settings > Data API > Exposed schemas に
-- my_build_up_tool を追加しないと API から見えないので注意。

create schema if not exists my_build_up_tool;

grant usage on schema my_build_up_tool to anon, authenticated, service_role;
alter default privileges in schema my_build_up_tool
  grant all on tables to anon, authenticated, service_role;

-- daily_tasks
create table my_build_up_tool.daily_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  date_jst date not null,
  task_text text not null,
  done boolean not null default false,
  position integer not null default 0,
  checked_at timestamptz,
  created_at timestamptz not null default now()
);

-- 既存DBに対しては下記を実行してカラムを追加すること:
-- alter table my_build_up_tool.daily_tasks add column if not exists position integer not null default 0;

alter table my_build_up_tool.daily_tasks enable row level security;

create policy "Allow all"
  on my_build_up_tool.daily_tasks for all
  using (true)
  with check (true);

-- rest_days
create table my_build_up_tool.rest_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  date_jst date not null unique,
  created_at timestamptz not null default now()
);

alter table my_build_up_tool.rest_days enable row level security;

create policy "Allow all"
  on my_build_up_tool.rest_days for all
  using (true)
  with check (true);

-- work_hours
create table my_build_up_tool.work_hours (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  date_jst date not null unique,
  work_hours_part integer,
  work_minutes_part integer,
  comment text,
  updated_at timestamptz not null default now()
);

alter table my_build_up_tool.work_hours enable row level security;

create policy "Allow all"
  on my_build_up_tool.work_hours for all
  using (true)
  with check (true);

-- daily_titles
create table my_build_up_tool.daily_titles (
  id uuid primary key default gen_random_uuid(),
  date_jst date not null,
  title text not null,
  position integer not null default 0,
  created_at timestamptz default now()
);

-- 既存DBに対しては下記を実行してカラムを追加すること:
-- alter table my_build_up_tool.daily_titles add column if not exists position integer not null default 0;

alter table my_build_up_tool.daily_titles enable row level security;

create policy "Allow all"
  on my_build_up_tool.daily_titles for all
  using (true)
  with check (true);

-- project_tasks と non_business_tasks (旧「タスク」タブ: 事業/事業外) は削除済み。
-- 既存DBに対しては下記を実行してテーブルを削除すること:
-- drop table if exists my_build_up_tool.project_tasks;
-- drop table if exists my_build_up_tool.non_business_tasks;

-- recurring_tasks (ホーム画面の「日々のタスク」。日付に紐づかないテンプレート一覧。
-- 「タスクに追加」ボタンでその日の daily_tasks にテキストをコピーするだけなので、
-- 後から編集しても既にコピー済みの daily_tasks 側には影響しない)
create table my_build_up_tool.recurring_tasks (
  id uuid primary key default gen_random_uuid(),
  task_text text not null,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

alter table my_build_up_tool.recurring_tasks enable row level security;

create policy "Allow all"
  on my_build_up_tool.recurring_tasks for all
  using (true)
  with check (true);

-- passwords (タスクページの右にある「パスワード」タブ用。媒体ごとのメール・パスワード管理)
create table my_build_up_tool.passwords (
  id uuid primary key default gen_random_uuid(),
  media text not null default '',
  email text not null default '',
  password text not null default '',
  note text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);

-- 既存DBに対しては下記を実行してカラムを追加すること:
-- alter table my_build_up_tool.passwords add column if not exists note text not null default '';

alter table my_build_up_tool.passwords enable row level security;

create policy "Allow all"
  on my_build_up_tool.passwords for all
  using (true)
  with check (true);
