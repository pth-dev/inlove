---
name: pwa-push
description: Cấu hình PWA (manifest, icon, service worker) và Web Push (VAPID) cho Inlove; test cài app và thông báo trên iOS/Android. Dùng khi làm việc với manifest, sw.js, thông báo đẩy hoặc widget API.
---

# PWA & Web Push

## Manifest
- File `src/app/manifest.ts` (metadata route của Next.js — đọc `node_modules/next/dist/docs` mục manifest trước khi sửa).
- `name: "Inlove"`, `display: "standalone"`, `background_color` & `theme_color`: `#0B0B0B`, icon 192/512 + maskable trong `public/icons/`.

## Service worker
- `public/sw.js`: xử lý `push` (hiện notification có `image` thumbnail) và `notificationclick` (mở `/photo/<id>`).
- Đăng ký trong client component sau khi người dùng bấm "Bật thông báo" (không tự hỏi quyền khi vừa mở app).

## VAPID
- Tạo key: `npx web-push generate-vapid-keys` → `.env.local`: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT=mailto:...`.
- Lưu `PushSubscription` vào `profiles.push_subscription`.
- Gửi trong server (`src/lib/push/`) bằng `web-push`; xóa subscription khi nhận 404/410.

## Sự kiện gửi push
| Sự kiện | Nội dung |
|---|---|
| Ảnh mới | "<tên> vừa gửi ảnh" + thumbnail |
| Reaction | "<tên> đã thả tim ảnh của bạn" |
| Kỷ niệm | "Ngày mai là 500 ngày yêu nhau" (cron) |

Không dùng emoji trong nội dung push (Rule số 1).

## Test
- iOS: chỉ nhận push khi app đã **Thêm vào Màn hình chính** (iOS 16.4+).
- Chrome DevTools → Application → Manifest / Service Workers; Lighthouse mục PWA.
