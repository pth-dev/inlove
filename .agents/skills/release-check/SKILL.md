---
name: release-check
description: Checklist kiểm tra trước khi báo hoàn thành tính năng hoặc deploy Inlove lên Vercel (lint, test, build, kiểm tra 2 tài khoản, RLS, PWA).
---

# Release Check

1. `npm run lint` — 0 lỗi.
2. `npm run test` — Vitest pass.
3. `npm run build` — build thành công, không có lỗi prerender (Date.now/Math.random trong render).
4. Xem nhanh `/design-preview` ở width 375px: không vỡ layout.
5. Luồng 2 tài khoản (trình duyệt thường + ẩn danh):
   - Ghép đôi bằng link; mở lại link cũ bằng tài khoản thứ 3 → bị từ chối.
   - A gửi ảnh → B thấy ngay (realtime); B react → A thấy mưa emoji.
6. RLS: tài khoản ngoài couple không đọc được `photos`, `messages`, `milestones`, file trong bucket.
7. PWA: manifest hợp lệ, service worker đăng ký, push nhận được trên 1 máy thật.
8. Biến môi trường trên Vercel đủ: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, VAPID keys, `CRON_SECRET`.
