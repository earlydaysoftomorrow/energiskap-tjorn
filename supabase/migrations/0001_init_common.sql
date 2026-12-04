-- 0001_init_common.sql
-- Shared schema and helpers for all projects in the "kooperativen" Supabase instance.
-- Run once; later per-project migrations (0002, 0003 …) add their own schemas on top.

create schema if not exists common;
grant usage on schema common to authenticated, anon;

create extension if not exists pgcrypto;

-- Helper: current_user_role(schema, uid) looks in <schema>.profiles for the role.
-- Each project schema defines its own profiles table; this function is just a shortcut.
create or replace function common.has_role(schema_name text, required_roles text[])
returns boolean language plpgsql stable security definer as $$
declare
  current_role_name text;
begin
  execute format(
    'select role from %I.profiles where id = auth.uid()', schema_name
  ) into current_role_name;
  return current_role_name = any(required_roles);
end;
$$;

grant execute on function common.has_role(text, text[]) to authenticated;

-- Helper: set updated_at on any table that has that column.
create or replace function common.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
