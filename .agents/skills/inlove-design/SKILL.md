---
name: inlove-design
description: Tạo hoặc sửa component / màn hình UI của Inlove đúng design system (Locket dark, vàng + hồng). Dùng khi thêm component vào src/components hoặc src/features/*/components, dựng màn hình mới, hoặc review UI.
---

# Inlove Design Workflow

1. **Đọc** `.agents/rules/design-system.md` và phần liên quan trong `docs/design-system.md`.
2. **Chọn tầng đặt component**:
   - Không có nghiệp vụ, tái sử dụng được → `src/components/ui/`.
   - Khung trang → `src/components/layout/`.
   - Gắn với 1 tính năng → `src/features/<feature>/components/`.
3. **Tái sử dụng trước**: kiểm tra `src/components/ui/index.ts` — ưu tiên ghép `Button`, `IconButton`, `Pill`, `Avatar`, `PhotoFrame`, `Thumbnail`, `StatCard`, `SegmentedControl`, `Input`.
4. **Viết component**:
   - Named export, props có type rõ ràng, nhận `className` và ghép bằng `cn()`.
   - Variants bằng `cva` (xem `Button.tsx` làm mẫu).
   - Chỉ thêm `"use client"` khi cần state/effect/event/animation.
   - Không gọi `Date.now()`/`new Date()`/`Math.random()` trong render (cacheComponents) — dùng `useEffect`.
5. **Checklist mobile** trước khi xong:
   - [ ] **Không có emoji** (Rule số 1) — chỉ icon lucide-react.
   - [ ] Chỉ dùng token màu/radius, không hex.
   - [ ] Vùng chạm ≥ 44px, `IconButton` có `label`.
   - [ ] Safe-area (`pt-safe`/`pb-safe`) cho thanh trên/dưới.
   - [ ] Text tiếng Việt, không tràn ở width 360px.
   - [ ] Hiệu ứng lớn tắt khi `useReducedMotion()`.
6. **Thêm vào `/design-preview`** (nếu là primitive hoặc màn hình mới) để xem trên điện thoại.
7. Chạy `npm run lint` và `npm run build`.
