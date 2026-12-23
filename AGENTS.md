# Inlove — Project Rules

## Rule số 1 — CẤM dùng emoji trong UI chrome
- **Không dùng emoji** trong text hiển thị, tiêu đề, nút bấm, thông báo push, metadata, placeholder, dữ liệu mẫu hay tài liệu UI — mọi biểu tượng UI dùng **icon lucide-react** (SVG).
- **Ngoại lệ duy nhất**: Thanh **Reaction thả cảm xúc trên ảnh** và **hiệu ứng mưa reaction** dùng bộ **Apple iPhone Emoji** lưu cục bộ tại `public/reactions/*.png` (xem `src/features/locket/lib/reactions.ts`).

Inlove là PWA riêng tư cho **đúng 2 người** (một cặp đôi): chia sẻ ảnh kiểu **Locket** + đếm ngày yêu kiểu **InLove**.

## Sản phẩm
- **Locket-first**: mở app là vào Camera. Thứ tự ưu tiên: Locket (chụp/gửi/xem/react ảnh) → Đếm ngày yêu → Kỷ niệm & cài đặt.
- Ghép đôi bằng **1 link mời dùng 1 lần** (`/join/[token]`). Đăng nhập bằng **Google** (Supabase Auth).
- Toàn bộ UI bằng **tiếng Việt**, mobile-first (360–430px), hỗ trợ **Dark Mode (`#171413` Warm Espresso)** và **Light Mode (`#FAF8F5` Warm Paper)** theo quy tắc màu **60–30–10**.
- Không bao giờ để lộ dữ liệu ra ngoài couple: mọi bảng & bucket Supabase bật RLS theo `couple_id`.

## Tech stack
- Next.js 16 App Router (`cacheComponents` + `partialPrefetching` bật), React 19, TypeScript strict.
- Tailwind CSS v4 (tokens trong `src/app/globals.css` `@theme`), Framer Motion, lucide-react, `cn()` = clsx + tailwind-merge, `cva` cho variants.
- Supabase (`@supabase/ssr`), zod cho validate, date-fns (locale `vi`), Vitest.

## Kiến trúc (xem `docs/design-system.md` Phần 2–3)
- `src/components/ui` — primitives, không có logic nghiệp vụ, không import Supabase.
- `src/components/layout` — khung app (AppShell, TopBar...).
- `src/features/<feature>/{components,hooks,lib,actions.ts,queries.ts,types.ts}` — nghiệp vụ. Feature không import nội bộ feature khác.
- Phụ thuộc một chiều: `app` → `features` → `components/layout` → `components/ui` → `lib`.
- `page.tsx`/`layout.tsx` là Server Component; `"use client"` đặt càng sâu càng tốt.
- Ghi dữ liệu bằng Server Actions (`actions.ts`) + zod.
- Với `cacheComponents`: **không gọi `Date.now()` / `new Date()` / `Math.random()` khi render**; đọc thời gian trong `useEffect`/event handler, hoặc bọc trong `<Suspense>`.

## Quy ước
- Component `PascalCase.tsx`, named export, 1 component/file; hook `useXxx.ts`; alias `@/*` → `src/*`.
- **Không hardcode màu/radius** — chỉ dùng semantic token (`bg-canvas`, `bg-surface`, `bg-surface-high`, `text-ink`, `bg-primary`, `border-secondary`, `bg-online`, `rounded-frame`...). Xem `.agents/rules/design-system.md`.
- Terracotta Rose (`primary`) = 1 CTA chính/màn, tab active, tim & đếm ngày yêu, tin nhắn đi; Warm Honey (`secondary`) = vòng nút chụp Locket, nút Camera, cột mốc sắp tới & mã ghép đôi; Soft Sage (`online`) = chấm Online & hoàn thành Bucket List.
- Vùng chạm ≥ 44px, tôn trọng safe-area và `prefers-reduced-motion`.
- Trước khi báo xong: `npm run lint`, `npm run test`, `npm run build` đều phải pass.

## Skills của dự án (`.agents/skills/`)
- `inlove-design` — tạo component/màn hình đúng design system.
- `supabase-inlove` — thêm bảng/migration + RLS cho couple.
- `pwa-push` — manifest, service worker, Web Push.
- `release-check` — checklist trước khi deploy.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
