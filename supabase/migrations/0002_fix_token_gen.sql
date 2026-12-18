-- Fix: Không phụ thuộc extensions.gen_random_bytes trong search_path = public
-- Dùng hàm core gen_random_uuid() của PostgreSQL (luôn hoạt động trên mọi schema)

alter table public.couples
  alter column widget_token set default replace(gen_random_uuid()::text, '-', '');

create or replace function public.generate_invite_token()
returns text
language sql
volatile
set search_path = public
as $$
  select substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)
$$;
