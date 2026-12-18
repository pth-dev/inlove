---
name: supabase-inlove
description: Thêm hoặc sửa bảng, migration, RLS policy, storage bucket, realtime trên Supabase cho Inlove. Dùng khi đụng tới schema DB, quyền truy cập dữ liệu cặp đôi, hoặc truy vấn Supabase.
---

# Supabase cho Inlove

## Nguyên tắc
- Mỗi dòng dữ liệu thuộc về 1 `couple_id`. Chỉ 2 thành viên của couple được đọc/ghi.
- Migration mới: `supabase/migrations/NNNN_<mo_ta>.sql` (số tăng dần), không sửa migration đã chạy.
- Luôn `alter table ... enable row level security;` và viết policy ngay trong cùng migration.

## Hàm helper (đã có trong 0001_init.sql)
```sql
create or replace function public.my_couple_id() returns uuid
language sql stable security definer set search_path = public as $$
  select couple_id from public.profiles where id = auth.uid()
$$;
```

## Mẫu policy cho bảng có `couple_id`
```sql
alter table public.<table> enable row level security;
create policy "<table>_select_couple" on public.<table>
  for select using (couple_id = public.my_couple_id());
create policy "<table>_insert_couple" on public.<table>
  for insert with check (couple_id = public.my_couple_id());
create policy "<table>_update_own" on public.<table>
  for update using (couple_id = public.my_couple_id());
```
Bảng con (vd `reactions` theo `photo_id`): kiểm tra qua `exists (select 1 from photos p where p.id = photo_id and p.couple_id = public.my_couple_id())`.

## Storage
- Bucket `photos` **private**, đường dẫn `<couple_id>/<photo_id>.webp`.
- Policy dựa trên `(storage.foldername(name))[1]::uuid = public.my_couple_id()`.
- Hiển thị bằng signed URL (server) — không public URL.

## Code
- Server: `createClient()` từ `src/lib/supabase/server.ts`; client: `src/lib/supabase/client.ts`.
- Sau khi đổi schema: `npx supabase gen types typescript --project-id <id> > src/lib/supabase/database.types.ts`.
- Ghi dữ liệu trong `features/*/actions.ts` (Server Action + zod), đọc trong `queries.ts`.

## Test RLS
Đăng nhập 2 tài khoản cùng couple + 1 tài khoản ngoài; xác nhận tài khoản ngoài nhận mảng rỗng / lỗi khi select/insert.
