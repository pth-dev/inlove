# Inlove Design System — Bắt buộc (Warm Editorial 60–30–10)

> **Rule số 1: CẤM emoji trong UI chrome.** Không dùng emoji trong text, nút bấm, tiêu đề, push, dữ liệu mẫu (dùng icon `lucide-react`). **Ngoại lệ duy nhất**: Thanh thả cảm xúc trên ảnh và mưa reaction dùng bộ Apple iPhone Emoji PNG cục bộ (`public/reactions/*.png`).

Tokens định nghĩa trong `src/app/globals.css` (`:root`, `html.dark`, `@theme inline`). Hỗ trợ song song **Dark Mode (`#171413` Warm Espresso)** và **Light Mode (`#FAF8F5` Warm Paper)**.

## Bốn điều cấm "AI UI"
1. Không dùng gradient sặc sỡ trên nút, viền avatar, thanh tiến độ hay nền card.
2. Không dùng glow/neon shadow (`shadow-glow-*`, `radial-gradient` phát sáng).
3. Không tô icon cầu vồng — icon mặc định dùng `text-ink-sec`, chỉ đổi `text-primary` khi active.
4. Không dùng nền đen tuyền `#000000` (dùng `#171413`) và không dùng nền hồng sến ở Light Mode (dùng `#FAF8F5`).

## Quy tắc phân bổ màu 60–30–10 (Chỉ dùng class token, cấm hex trong component)
| Class | Ý nghĩa |
|---|---|
| `bg-canvas` | Nền chính toàn màn hình (`#171413` Dark / `#FAF8F5` Light) |
| `bg-surface` + `border-line` | Card, modal, sheet (`#23201F` Dark / `#FFFFFF` Light) kèm viền mảnh `1px` |
| `bg-surface-high` | Input, pill, chip, nút phụ (`#2E2A28` Dark / `#F2EEE8` Light) |
| `text-ink` / `text-ink-sec` / `text-ink-tert` | 3 cấp chữ chính / phụ / nhãn & giờ |
| `bg-primary` + `text-primary-fg` | **Terracotta Rose (`#E05A6D` / `#C94256`)**: 1 CTA chính/màn, tab active, vòng/tim đếm ngày yêu, tin nhắn gửi đi |
| `border-secondary` / `text-secondary` | **Warm Honey (`#E8A838` / `#C47F17`)**: chỉ dùng cho vòng nút chụp Locket (`border-4`), nút Camera ở `BottomNav`, cột mốc sắp tới và mã ghép đôi |
| `bg-online` / `text-online` | **Soft Sage (`#52B788` / `#2D8A61`)**: chỉ dùng cho chấm Online và mục hoàn thành Bucket List |
| `bg-overlay` | Pill caption bán trong suốt trên ảnh, backdrop modal |

## Typography & Shape
- Font **`Inter`** (`font-sans`, subset `vietnamese`), bắt buộc `tabular-nums` cho mọi bộ đếm ngày/giờ/phút/giây.
- Bo góc nhất quán: Khung ảnh Locket 1:1 `rounded-frame` (`38px`), Card `rounded-card` (`28px`), Input/Control `rounded-2xl` (`16px`), Pill/Nav `rounded-full` / `rounded-[26px]`.

## Layout & a11y
- Khung `max-w-app` (`430px`) giữa màn hình, lề ngang `16px` (`px-4`), tôn trọng `pt-safe` / `pb-safe`.
- Vùng chạm >= `44px`; nút chụp `80px`; `IconButton` luôn có `label`.
- Tôn trọng `useReducedMotion()` cho hiệu ứng lớn.
