---
name: inlove-design
description: >-
  Thiết kế, xây dựng hoặc rà soát giao diện cho Inlove (Locket + InLove) theo
  hệ thống Warm Editorial 60–30–10 (Dark #171413 / Light #FAF8F5), font Inter,
  kỷ luật Anti-AI-UI và 6 màn hình cốt lõi. Dùng mỗi khi tạo/sửa component trong
  src/components hoặc src/features/*/components, thêm màn hình mới hoặc review UI.
---

# Inlove Design Skill — Warm Editorial 60–30–10

Đọc thêm đặc tả chi tiết 6 màn hình khi dựng hoặc sửa màn mới: [6-screens-blueprint.md](./references/6-screens-blueprint.md).

## 1. Bốn điều cấm "AI UI" & Rule số 1 (Bắt buộc)
1. **Không gradient sặc sỡ**: Cấm gradient hồng-cam, tím-xanh, cầu vồng trên nút, viền avatar, thanh tiến độ hay nền card.
2. **Không glow / neon shadow**: Không dùng `shadow-rose-500/30`, `shadow-glow-*`, hay `radial-gradient` phát sáng sau nền.
3. **Không tô icon cầu vồng**: Icon mặc định dùng `text-ink-sec` (`var(--text-secondary)`), chỉ đổi sang `text-primary` (`var(--brand-primary)`) khi active.
4. **Không nền đen tuyền `#000000` hay hồng cánh sen**: Dark Mode dùng than ấm `bg-canvas` (`#171413`); Light Mode dùng giấy ấm `bg-canvas` (`#FAF8F5`).
5. **Rule số 1 — CẤM emoji trong UI chrome**: Toàn bộ text, nút bấm, tiêu đề, thông báo đẩy, dữ liệu mẫu chỉ dùng icon `lucide-react` đơn sắc. Ngoại lệ duy nhất là thanh thả cảm xúc và mưa reaction dùng ảnh Apple PNG cục bộ (`public/reactions/*.png`).

## 2. Quy tắc phân bổ màu 60–30–10 (Chỉ dùng Semantic Tokens)
Tuyệt đối không hardcode mã hex trong component; chỉ dùng class Tailwind v4 từ `src/app/globals.css`:

| Tỷ lệ | Vai trò | Semantic Classes |
|---|---|---|
| **60%** | Nền trung tính phẳng 3 bậc | `bg-canvas` -> `bg-surface border border-line` -> `bg-surface-high` |
| **30%** | Chữ & Cấu trúc 3 cấp tương phản | `text-ink` (chính) · `text-ink-sec` (phụ) · `text-ink-tert` (nhãn/giờ) · `border-line` / `border-line-strong` |
| **10%** | Màu chủ đạo (Terracotta Rose) | `bg-primary` / `text-primary` / `bg-primary-soft` / `text-primary-fg` — Tối đa **1 CTA chính/màn hình**, tab active, vòng/tim đếm ngày yêu, bong bóng tin nhắn gửi đi |
| **10%** | Màu phụ Locket DNA (Warm Honey) | `border-secondary` / `text-secondary` / `bg-secondary-soft` — Chỉ dùng cho vòng nút chụp (`border-4 border-secondary`), nút Camera ở `BottomNav`, thanh tiến độ cột mốc và mã ghép đôi |
| **Trạng thái** | Soft Sage | `bg-online` / `text-online` — Chỉ dùng cho chấm Online và mục hoàn thành trong Bucket List |

## 3. Nguyên tắc Bố cục & Ngôn từ (chắt lọc từ Taste Skill)
- **Một điểm nhấn áp đảo**: Số liệu chủ đạo (như số ngày yêu) tạo tương phản cỡ chữ >= 6× so với chữ phụ (`tracking-[-0.04em]`, `leading-[0.92]`, `tabular-nums`).
- **Tối đa 2 tầng hộp (`Two levels, never three`)**: Không lồng card trong card; các chỉ số lặp mở (như `08 giờ | 42 phút | 19 giây`) đặt trực tiếp trên nền `bg-canvas`, ngăn cách bằng vạch mảnh `1px` `bg-line-strong` ở cỡ chữ đọc tự nhiên.
- **In câu trả lời chính trước & đúng mẫu số**: Ví dụ *"Còn 28 ngày tới mốc 400 ngày · 20/01/2027"* đo trên chặng `365 -> 400`, không dùng nhãn in hoa eyebrow phía trên tiêu đề hay huy hiệu phần trăm trang trí vô nghĩa.
- **Hình học nhất quán**: Khung ảnh Locket 1:1 `rounded-frame` (`38px`), Card `rounded-card` (`28px`), Input/Control `rounded-2xl` (`16px`), Pill/Nav `rounded-full` / `rounded-[26px]`.

## 4. Quy trình thực hiện & Checklist kiểm tra
1. Chọn đúng tầng: `src/components/ui/` (primitives không nghiệp vụ) -> `src/components/layout/` -> `src/features/<feature>/components/`.
2. Không gọi `Date.now()` / `new Date()` / `Math.random()` trực tiếp khi render (Next.js 16 `cacheComponents`).
3. Kiểm tra trên cả **Dark (`#171413`)** và **Light (`#FAF8F5`)** ở bề rộng `360px–430px`: vùng chạm >= `44px`, tôn trọng `pt-safe` / `pb-safe` và `prefers-reduced-motion`.
4. Chạy `npm run lint`, `npm run test`, `npm run build` đều pass trước khi kết thúc.
