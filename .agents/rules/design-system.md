---
trigger: always_on
---

# Inlove Design System — bắt buộc

> **Rule số 1: CẤM emoji trong UI chrome.** Không dùng emoji trong text, nút bấm, tiêu đề, push, dữ liệu mẫu (dùng icon `lucide-react`). **Ngoại lệ duy nhất**: Reaction thả cảm xúc trên ảnh dùng bộ Apple iPhone Emoji (`public/reactions/*.png`).

Nguồn đầy đủ: `docs/design-system.md`. Tokens định nghĩa trong `src/app/globals.css` (`@theme`).

## Màu (chỉ dùng class token, không hex trong component — chuẩn Locket OLED Dark)
| Class | Ý nghĩa |
|---|---|
| `bg-bg` | Nền đen tuyền OLED `#000000` |
| `bg-surface` / `bg-surface-2` | Bề mặt xám than Apple `#1C1C1E` / `#2C2C2E` (không viền cứng) |
| `text-text` / `text-text-muted` / `text-text-subtle` | Chữ chính `#FFFFFF` / phụ `#8E8E93` / mờ `#636366` |
| `bg-accent` + `text-accent-fg` | **Vàng hổ phách Locket `#FFB800`** phẳng (KHÔNG glow): nút chụp, CTA chính |
| `text-love` | **Đỏ tim Apple `#FF3B30`** tiết chế (chỉ cho icon tim đặc / chấm nhỏ, không làm nền neon) |
| `bg-overlay` | Caption trên ảnh, backdrop |

Không dùng hiệu ứng glow neon (`shadow-glow-*`). Tối đa 1 nút vàng nổi bật / màn hình.

## Icon
Ưu tiên dùng bộ icon đặc/đậm chuẩn SF Symbols tại `src/components/icons/LocketIcons.tsx` thay cho icon nét mảnh web. Reaction thả cảm xúc trên ảnh dùng bộ Apple iPhone Emoji (`public/reactions/*.png` + `AppleEmojiPickerSheet`).

## Typography
Font Be Vietnam Pro (`font-sans`). Scale: `text-display` (số ngày), `text-title-lg`, `text-title`, `text-body`, `text-body-sm`, `text-caption`. Số đếm dùng `tabular-nums`.

## Shape
`rounded-photo` (40px, khung ảnh/camera), `rounded-card` (24px), `rounded-thumb` (12px), `rounded-full` (pill, nút, avatar). Ảnh luôn tỷ lệ 1:1.
Glow: `shadow-glow-accent` (nút chụp), `shadow-glow-love` (trái tim).

## Layout & a11y
- Khung `max-w-app` (430px) giữa màn hình, lề ngang 16px (`px-4`).
- Safe-area: dùng `pt-safe` / `pb-safe` utilities.
- Vùng chạm ≥ 44px; nút chụp 80px; `IconButton` luôn có `label`.
- Animation qua Framer Motion; kiểm tra `useReducedMotion()` cho hiệu ứng lớn (mưa emoji, heartbeat).
- Icon: lucide-react, stroke 2, size 24 (top bar) / 28 (camera controls).
