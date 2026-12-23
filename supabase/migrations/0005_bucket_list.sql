-- Inlove — Bucket List (Danh sách việc cặp đôi muốn cùng làm)
-- Bật RLS chặt chẽ theo couple_id (chỉ 2 thành viên cùng couple được đọc/ghi).

create table if not exists public.bucket_items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_bucket_items_couple_created
  on public.bucket_items(couple_id, is_completed asc, created_at desc);

alter table public.bucket_items enable row level security;

create policy "bucket_items_select_couple" on public.bucket_items
  for select using (couple_id = public.my_couple_id());

create policy "bucket_items_insert_couple" on public.bucket_items
  for insert with check (
    couple_id = public.my_couple_id()
    and created_by = auth.uid()
  );

create policy "bucket_items_update_couple" on public.bucket_items
  for update using (couple_id = public.my_couple_id())
  with check (couple_id = public.my_couple_id());

create policy "bucket_items_delete_couple" on public.bucket_items
  for delete using (couple_id = public.my_couple_id());
