-- Inlove — Migration 0003: Couple Realtime Chat (independent of photo overlay) & Live Photo Video
-- Chạy file này trong Supabase SQL Editor.

-- ============================================================================
-- 1. PHOTOS: Hỗ trợ Live Photo (video 3s vuông 1:1 + poster WebP)
-- ============================================================================

alter table public.photos
  add column if not exists media_type text not null default 'image'
    check (media_type in ('image', 'live_video')),
  add column if not exists video_path text;

-- ============================================================================
-- 2. MESSAGES: Chuyển sang khung trò chuyện 1-1 Realtime cho couple
--    (vừa trả lời trích dẫn ảnh, vừa nhắn tin tự do)
-- ============================================================================

alter table public.messages
  add column if not exists couple_id uuid references public.couples(id) on delete cascade;

-- Backfill couple_id cho các tin nhắn cũ từ bảng photos
update public.messages m
set couple_id = p.couple_id
from public.photos p
where m.photo_id = p.id
  and m.couple_id is null;

-- Xóa các dòng mồ côi nếu có rồi đặt not null
delete from public.messages where couple_id is null;

alter table public.messages
  alter column couple_id set not null,
  alter column photo_id drop not null;

-- Đổi ràng buộc xóa ảnh -> giữ lại tin nhắn trong khung chat (set photo_id = null)
alter table public.messages
  drop constraint if exists messages_photo_id_fkey;

alter table public.messages
  add constraint messages_photo_id_fkey
    foreign key (photo_id) references public.photos(id) on delete set null;

create index if not exists idx_messages_couple_created
  on public.messages(couple_id, created_at asc);

-- ============================================================================
-- 3. RLS POLICIES CHO MESSAGES THEO COUPLE_ID
-- ============================================================================

drop policy if exists "messages_select_couple" on public.messages;
drop policy if exists "messages_insert_couple" on public.messages;

create policy "messages_select_couple" on public.messages
  for select using (couple_id = public.my_couple_id());

create policy "messages_insert_couple" on public.messages
  for insert with check (
    couple_id = public.my_couple_id()
    and user_id = auth.uid()
  );
