-- Inlove — Initial Schema, RLS Policies, Storage & One-Time Invite RPCs
-- Chạy toàn bộ file này trong Supabase SQL Editor.

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  invite_token text unique,
  love_start_date date not null default current_date,
  theme text not null default 'locket-dark',
  widget_token text unique not null default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  couple_id uuid references public.couples(id) on delete set null,
  display_name text not null default 'Người dùng',
  nickname text,
  avatar_url text,
  birthday date,
  push_subscription jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  image_path text not null,
  caption text check (caption is null or char_length(caption) <= 140),
  created_at timestamptz not null default now()
);

create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.photos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction_key text not null check (reaction_key in ('heart', 'sparkles', 'laugh', 'flame', 'star')),
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.photos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now()
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text,
  event_date date not null,
  cover_path text,
  is_recurring boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_couple_id on public.profiles(couple_id);
create index if not exists idx_photos_couple_created on public.photos(couple_id, created_at desc);
create index if not exists idx_reactions_photo_id on public.reactions(photo_id);
create index if not exists idx_messages_photo_created on public.messages(photo_id, created_at asc);
create index if not exists idx_milestones_couple_date on public.milestones(couple_id, event_date desc);

-- ============================================================================
-- 2. HELPER FUNCTIONS & AUTH TRIGGER
-- ============================================================================

create or replace function public.my_couple_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select couple_id from public.profiles where id = auth.uid()
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, 'Người dùng'), '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 3. ONE-TIME INVITE LINK RPCS (TỐI ĐA 2 THÀNH VIÊN / COUPLE)
-- ============================================================================

create or replace function public.generate_invite_token()
returns text
language sql
volatile
set search_path = public
as $$
  select substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)
$$;

-- Tạo couple mới (hoặc trả về couple hiện tại nếu chưa ghép đôi xong)
create or replace function public.create_couple_invite()
returns table (couple_id uuid, invite_token text, member_count bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_couple_id uuid;
  v_token text;
  v_count bigint;
begin
  if v_uid is null then
    raise exception 'Chưa đăng nhập';
  end if;

  select p.couple_id into v_couple_id
  from public.profiles p
  where p.id = v_uid;

  if v_couple_id is null then
    v_token := public.generate_invite_token();
    insert into public.couples (invite_token)
    values (v_token)
    returning id into v_couple_id;

    update public.profiles
    set couple_id = v_couple_id, updated_at = now()
    where id = v_uid;

    return query select v_couple_id, v_token, 1::bigint;
    return;
  end if;

  select count(*) into v_count
  from public.profiles
  where profiles.couple_id = v_couple_id;

  select c.invite_token into v_token
  from public.couples c
  where c.id = v_couple_id;

  if v_count < 2 and v_token is null then
    v_token := public.generate_invite_token();
    update public.couples
    set invite_token = v_token
    where id = v_couple_id;
  end if;

  return query select v_couple_id, v_token, v_count;
end;
$$;

-- Tạo lại link mời mới (hủy link cũ ngay lập tức)
create or replace function public.regenerate_invite_token()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_couple_id uuid;
  v_count bigint;
  v_token text;
begin
  if v_uid is null then
    raise exception 'Chưa đăng nhập';
  end if;

  select couple_id into v_couple_id
  from public.profiles
  where id = v_uid;

  if v_couple_id is null then
    raise exception 'Bạn chưa tạo không gian cặp đôi';
  end if;

  select count(*) into v_count
  from public.profiles
  where couple_id = v_couple_id;

  if v_count >= 2 then
    raise exception 'Không gian đã đủ 2 người';
  end if;

  v_token := public.generate_invite_token();
  update public.couples
  set invite_token = v_token
  where id = v_couple_id;

  return v_token;
end;
$$;

-- Xem thông tin người mời trên trang /join/[token] (chỉ trả tên + avatar, không lộ dữ liệu khác)
create or replace function public.get_invite_preview(p_token text)
returns table (inviter_name text, inviter_avatar text, is_valid boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_couple_id uuid;
  v_count bigint;
  v_name text;
  v_avatar text;
begin
  if p_token is null or trim(p_token) = '' then
    return query select null::text, null::text, false;
    return;
  end if;

  select id into v_couple_id
  from public.couples
  where invite_token = trim(p_token);

  if v_couple_id is null then
    return query select null::text, null::text, false;
    return;
  end if;

  select count(*) into v_count
  from public.profiles
  where couple_id = v_couple_id;

  if v_count >= 2 then
    return query select null::text, null::text, false;
    return;
  end if;

  select display_name, avatar_url
  into v_name, v_avatar
  from public.profiles
  where couple_id = v_couple_id
  limit 1;

  return query select v_name, v_avatar, true;
end;
$$;

-- Chấp nhận link mời (dùng đúng 1 lần, khóa couple sau khi đủ 2 người)
create or replace function public.accept_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing_couple uuid;
  v_target_couple uuid;
  v_count bigint;
begin
  if v_uid is null then
    raise exception 'Vui lòng đăng nhập trước khi kết nối';
  end if;

  select couple_id into v_existing_couple
  from public.profiles
  where id = v_uid;

  -- Khóa dòng couple để tránh race condition
  select id into v_target_couple
  from public.couples
  where invite_token = trim(p_token)
  for update;

  if v_target_couple is null then
    raise exception 'Link mời không hợp lệ hoặc đã được sử dụng';
  end if;

  if v_existing_couple is not null then
    if v_existing_couple = v_target_couple then
      return v_target_couple;
    end if;

    -- Nếu người dùng lỡ tạo couple trống 1 mình trước đó, cho phép rời couple trống đó
    select count(*) into v_count
    from public.profiles
    where couple_id = v_existing_couple;

    if v_count >= 2 then
      raise exception 'Tài khoản của bạn đã kết nối với một người khác';
    end if;
  end if;

  select count(*) into v_count
  from public.profiles
  where couple_id = v_target_couple;

  if v_count >= 2 then
    raise exception 'Link mời đã đủ 2 người sử dụng';
  end if;

  update public.profiles
  set couple_id = v_target_couple, updated_at = now()
  where id = v_uid;

  -- Xóa token ngay lập tức để link không thể dùng lại lần thứ 2
  update public.couples
  set invite_token = null
  where id = v_target_couple;

  -- Dọn couple trống cũ nếu có
  if v_existing_couple is not null and v_existing_couple <> v_target_couple then
    delete from public.couples where id = v_existing_couple;
  end if;

  return v_target_couple;
end;
$$;

grant execute on function public.get_invite_preview(text) to anon, authenticated;
grant execute on function public.create_couple_invite() to authenticated;
grant execute on function public.regenerate_invite_token() to authenticated;
grant execute on function public.accept_invite(text) to authenticated;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.couples enable row level security;
alter table public.profiles enable row level security;
alter table public.photos enable row level security;
alter table public.reactions enable row level security;
alter table public.messages enable row level security;
alter table public.milestones enable row level security;

-- couples
create policy "couples_select_member" on public.couples
  for select using (id = public.my_couple_id());

create policy "couples_update_member" on public.couples
  for update using (id = public.my_couple_id())
  with check (id = public.my_couple_id());

-- profiles (đọc chính mình + nửa kia trong cùng couple; chỉ sửa chính mình)
create policy "profiles_select_self_or_partner" on public.profiles
  for select using (
    id = auth.uid()
    or (couple_id is not null and couple_id = public.my_couple_id())
  );

create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

-- photos
create policy "photos_select_couple" on public.photos
  for select using (couple_id = public.my_couple_id());

create policy "photos_insert_couple" on public.photos
  for insert with check (
    couple_id = public.my_couple_id()
    and sender_id = auth.uid()
  );

create policy "photos_delete_sender" on public.photos
  for delete using (
    couple_id = public.my_couple_id()
    and sender_id = auth.uid()
  );

-- reactions
create policy "reactions_select_couple" on public.reactions
  for select using (
    exists (
      select 1 from public.photos p
      where p.id = photo_id and p.couple_id = public.my_couple_id()
    )
  );

create policy "reactions_insert_couple" on public.reactions
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.photos p
      where p.id = photo_id and p.couple_id = public.my_couple_id()
    )
  );

-- messages
create policy "messages_select_couple" on public.messages
  for select using (
    exists (
      select 1 from public.photos p
      where p.id = photo_id and p.couple_id = public.my_couple_id()
    )
  );

create policy "messages_insert_couple" on public.messages
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.photos p
      where p.id = photo_id and p.couple_id = public.my_couple_id()
    )
  );

-- milestones
create policy "milestones_select_couple" on public.milestones
  for select using (couple_id = public.my_couple_id());

create policy "milestones_insert_couple" on public.milestones
  for insert with check (couple_id = public.my_couple_id());

create policy "milestones_update_couple" on public.milestones
  for update using (couple_id = public.my_couple_id())
  with check (couple_id = public.my_couple_id());

create policy "milestones_delete_couple" on public.milestones
  for delete using (couple_id = public.my_couple_id());

-- ============================================================================
-- 5. STORAGE BUCKET (PRIVATE PHOTOS)
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

create policy "photos_storage_select_couple" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = public.my_couple_id()::text
  );

create policy "photos_storage_insert_couple" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = public.my_couple_id()::text
  );

create policy "photos_storage_delete_couple" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = public.my_couple_id()::text
  );

-- ============================================================================
-- 6. REALTIME PUBLICATION
-- ============================================================================

alter publication supabase_realtime add table public.couples;
alter publication supabase_realtime add table public.profiles;
alter publication supabase_realtime add table public.photos;
alter publication supabase_realtime add table public.reactions;
alter publication supabase_realtime add table public.messages;
