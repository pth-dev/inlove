# Inlove — Design System & Kiến trúc Component / Next.js

> Hướng A (Locket gốc): **nền tối, ảnh là trung tâm, vàng cho hành động, hồng cho tình yêu.**
> Tài liệu này là "luật" cho mọi màn hình — sẽ được chép vào repo (`docs/design-system.md` + `.agents/rules/design-system.md`) để AI và người cùng tuân theo.

---

## Phần 1 — Design Tokens

### 1.1 Màu sắc

| Token | Giá trị | Dùng cho |
|---|---|---|
| `bg` | `#0B0B0B` | Nền app |
| `surface` | `#161616` | Card, ô lịch trống, input |
| `surface-2` | `#222222` | Card nổi, sheet, hover/pressed |
| `border` | `#2A2A2A` | Viền mảnh 1px |
| `text` | `#FFFFFF` | Chữ chính |
| `text-muted` | `#9A9A9A` | Chữ phụ, thời gian |
| `text-subtle` | `#5C5C5C` | Placeholder, disabled |
| `accent` | `#FFC83D` | **Hành động chính**: nút chụp, CTA, toggle đang chọn |
| `accent-fg` | `#0B0B0B` | Chữ trên nền vàng |
| `love` | `#FF5C8A` | **Tình yêu**: trái tim, số ngày yêu, reaction, chấm có reaction |
| `love-soft` | `rgba(255,92,138,0.15)` | Nền glow quanh trái tim, badge |
| `success` / `danger` | `#3DDC97` / `#FF4D4F` | Trạng thái gửi thành công / lỗi |
| `overlay` | `rgba(0,0,0,0.55)` | Nền caption trên ảnh, modal backdrop |

> [!IMPORTANT]
> Quy tắc màu: **vàng = "bấm vào đây"**, **hồng = "tình yêu"**. Không dùng hồng cho nút chính, không dùng vàng cho trái tim. Mỗi màn hình tối đa **1 nút vàng nổi bật**.

### 1.2 Typography

- **Font**: [Be Vietnam Pro](https://fonts.google.com/specimen/Be+Vietnam+Pro) (hỗ trợ dấu tiếng Việt đẹp, dáng tròn hiện đại, gần với Locket) — nạp bằng `next/font/google`, subset `vietnamese`, `latin`.
- **Số đếm ngày yêu**: cùng font, weight 800, `font-variant-numeric: tabular-nums` (số không nhảy khi đếm giây).

| Token | Size / Line-height / Weight | Dùng cho |
|---|---|---|
| `display` | 64 / 1.0 / 800 | Số "365" |
| `title-lg` | 28 / 1.2 / 700 | Tiêu đề onboarding |
| `title` | 20 / 1.3 / 700 | Tiêu đề màn hình |
| `body` | 16 / 1.5 / 500 | Nội dung, input |
| `body-sm` | 14 / 1.4 / 500 | Caption, tên người |
| `caption` | 12 / 1.3 / 500 | Thời gian, nhãn phụ |

### 1.3 Spacing, bo góc, đổ bóng

- **Spacing**: thang 4px → `1=4, 2=8, 3=12, 4=16, 5=20, 6=24, 8=32, 10=40`. Lề màn hình mặc định **16px**.
- **Radius**:

| Token | Giá trị | Dùng cho |
|---|---|---|
| `radius-photo` | 40px | Khung camera / ảnh lớn (đặc trưng Locket) |
| `radius-card` | 24px | Card, sheet |
| `radius-thumb` | 12px | Thumbnail lưới/lịch |
| `radius-pill` | 9999px | Pill, nút, input, avatar |

- **Shadow / glow** (nền tối nên dùng glow thay bóng đổ):
  - `glow-accent`: `0 0 0 4px rgba(255,200,61,0.25)` — viền nút chụp.
  - `glow-love`: `0 0 40px rgba(255,92,138,0.45)` — trái tim đếm ngày.

### 1.4 Chuyển động (Framer Motion)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `duration-fast` | 120ms | Nhấn nút (scale 0.94) |
| `duration-base` | 220ms | Chuyển màn hình, mở sheet |
| `duration-slow` | 400ms | Ảnh mới xuất hiện |
| `spring` | `{ stiffness: 400, damping: 30 }` | Sheet, kéo vuốt |
| `heartbeat` | scale 1 → 1.12 → 1, 1.2s lặp | Trái tim giữa 2 avatar |

Tôn trọng `prefers-reduced-motion`: tắt mưa icon reaction và heartbeat.

### 1.5 Icon & hình ảnh
- **Rule số 1 — CẤM emoji**: không dùng emoji ở bất kỳ đâu trong UI, text, thông báo push hay dữ liệu mẫu.
- Icon: **lucide-react**, stroke 2, size 24 (thanh trên), 28 (điều khiển camera).
- Reaction cố định dùng icon lucide-react (xem `src/features/locket/lib/reactions.ts`): `Heart`, `Sparkles`, `Flame`, `Laugh`, `Star`.
- Ảnh: tỷ lệ **1:1**, WebP 1080px, luôn có `blurDataURL` / skeleton `surface`.

### 1.6 Quy tắc mobile / PWA
- Thiết kế cho **360–430px**; trên desktop hiển thị khung điện thoại giữa màn hình (`max-w-[430px] mx-auto`).
- Tôn trọng **safe-area** (`env(safe-area-inset-*)`) cho tai thỏ & thanh home.
- Vùng chạm **≥ 44×44px**; nút chụp 80px.
- Rung nhẹ (`navigator.vibrate(10)`) khi chụp / react (Android).
- Chỉ 1 theme tối ở MVP; tokens viết dạng CSS variable để thêm theme Pastel sau.

### 1.7 Cấu hình Tailwind v4 (`src/app/globals.css`)

```css
@import "tailwindcss";

@theme {
  --color-bg: #0B0B0B;
  --color-surface: #161616;
  --color-surface-2: #222222;
  --color-border: #2A2A2A;
  --color-text: #FFFFFF;
  --color-text-muted: #9A9A9A;
  --color-text-subtle: #5C5C5C;
  --color-accent: #FFC83D;
  --color-accent-fg: #0B0B0B;
  --color-love: #FF5C8A;
  --color-love-soft: rgb(255 92 138 / 0.15);
  --color-success: #3DDC97;
  --color-danger: #FF4D4F;
  --color-overlay: rgb(0 0 0 / 0.55);

  --font-sans: var(--font-be-vietnam), system-ui, sans-serif;

  --radius-photo: 40px;
  --radius-card: 24px;
  --radius-thumb: 12px;

  --text-display: 64px;
  --text-display--line-height: 1;
  --text-display--font-weight: 800;

  --shadow-glow-accent: 0 0 0 4px rgb(255 200 61 / 0.25);
  --shadow-glow-love: 0 0 40px rgb(255 92 138 / 0.45);
}

html { background: var(--color-bg); color: var(--color-text); color-scheme: dark; }
body { padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom); }
```

Dùng trong code: `bg-surface`, `text-love`, `rounded-photo`, `shadow-glow-love`… — **không hardcode mã màu trong component**.

---

## Phần 2 — Danh mục Component

Chia 3 tầng, phụ thuộc **một chiều**: `features` → `layout` → `ui`. `ui` không biết gì về Supabase hay nghiệp vụ.

```mermaid
flowchart TD
    Pages["app/ (routes, page.tsx)"] --> Features["features/* (nghiệp vụ)"]
    Pages --> Layout["components/layout"]
    Features --> Layout
    Features --> UI["components/ui (primitives)"]
    Layout --> UI
    Features --> Lib["lib/ (supabase, utils)"]
```

### 2.1 `components/ui` — Primitive dùng chung (không có logic nghiệp vụ)

| Component | Props chính | Ghi chú |
|---|---|---|
| `Button` | `variant: 'primary' \| 'secondary' \| 'ghost' \| 'danger'`, `size`, `loading`, `icon` | primary = vàng, pill |
| `IconButton` | `icon`, `label` (a11y), `size: 'md' \| 'lg'` | Nút tròn 44px nền `surface` |
| `Pill` | `icon?`, `tone: 'default' \| 'love' \| 'accent'` | "💕 365 ngày", "Lịch sử ↑" |
| `Avatar` | `src`, `name`, `size`, `ring?: 'love'` | Fallback chữ cái đầu |
| `AvatarPair` | `left`, `right`, `animated` | 2 avatar + trái tim đập |
| `PhotoFrame` | `src`, `alt`, `caption?`, `children` | Khung vuông `rounded-photo`, caption overlay |
| `Thumbnail` | `src`, `size`, `badge?` | Ô lưới/lịch, chấm hồng nếu có reaction |
| `SegmentedControl` | `options`, `value`, `onChange` | "Lưới \| Lịch" |
| `Input` / `TextArea` | chuẩn HTML + `leftIcon`, `rightSlot` | Pill tối "Trả lời..." |
| `Sheet` | `open`, `onClose`, `snap` | Bottom sheet kéo vuốt |
| `Dialog` | `open`, `title`, `actions` | Xác nhận xóa ảnh… |
| `Toast` | `tone`, `message` | "Đã gửi 💛" |
| `Skeleton` | `shape` | Loading ảnh/text |
| `EmptyState` | `icon`, `title`, `action?` | "Chưa có ảnh nào" |
| `StatCard` | `value`, `label` | Ô "08 giờ", "42 phút" |
| `Spinner` | `size` | |

### 2.2 `components/layout` — Khung app

| Component | Vai trò |
|---|---|
| `AppShell` | Khung `max-w-[430px]`, safe-area, nền `bg` |
| `TopBar` | `left`, `center`, `right` slots (avatar / pill / icon) |
| `ScreenHeader` | Nút back + tiêu đề + action phải |
| `FloatingAction` | Pill nổi đáy "📷 Chụp ảnh" |
| `SwipeUpHandle` | Vùng vuốt lên từ camera mở Lịch sử |
| `PinLockGate` | Phủ khóa PIN (Phase 5) |

### 2.3 `features/*` — Component nghiệp vụ (theo tính năng)

**`features/locket`** (ưu tiên 1)

| Component | Loại | Vai trò |
|---|---|---|
| `CameraView` | client | Stream `getUserMedia`, đổi cam, flash, chụp ra Blob |
| `ShutterButton` | client | Nút 80px viền vàng, animation nhấn |
| `CameraControls` | client | Gallery / flash / flip |
| `CaptureReview` | client | Xem lại ảnh vừa chụp + nhập caption + Gửi / Chụp lại |
| `LatestPhotoPeek` | client | Thumbnail ảnh mới nhất của người kia (realtime) |
| `PhotoViewer` | client | Xem full-screen, vuốt dọc giữa các ảnh |
| `PhotoMeta` | server-safe | Avatar + tên + "2 phút trước" |
| `ReactionBar` | client | 5 emoji, gửi reaction |
| `EmojiRain` | client | Hiệu ứng mưa emoji khi nhận reaction |
| `ReplyInput` / `MessageList` | client | Tin nhắn dưới ảnh |
| `PhotoGrid` | client | Lưới 3 cột, infinite scroll |
| `PhotoCalendar` | client | Lịch tháng, mỗi ngày 1 thumbnail |

**`features/love`** (ưu tiên 2)

| Component | Vai trò |
|---|---|
| `LoveDaysPill` | Pill "💕 365 ngày" trên camera |
| `LoveCounterHero` | Trái tim glow + số ngày lớn |
| `LoveBreakdown` | 6 `StatCard` năm/tháng/ngày/giờ/phút/giây (tick mỗi giây) |
| `CoupleProfile` | `AvatarPair` + tuổi + cung hoàng đạo |
| `NextMilestoneCard` | "Kỷ niệm tiếp theo: 500 ngày • còn 135 ngày" |

**`features/couple`** (onboarding & ghép đôi)

| Component | Vai trò |
|---|---|
| `GoogleSignInButton` | Đăng nhập Google qua Supabase |
| `InviteLinkCard` | Hiện link, copy, `navigator.share` |
| `JoinInvite` | Xử lý `/join/[token]` |
| `SetupLoveDate` | Chọn ngày bắt đầu yêu (lần đầu) |

**`features/memories`** — `MilestoneTimeline`, `MilestoneCard`, `MilestoneForm`.
**`features/settings`** — `ProfileForm`, `LoveDateForm`, `NotificationToggle`, `WidgetGuide`, `PinSetup`.

---

## Phần 3 — Cấu trúc thư mục Next.js (App Router, Next.js 16)

```text
d:\inlove\
├── AGENTS.md                         # Luật cho AI (tech stack, quy ước)
├── .agents/
│   ├── rules/design-system.md
│   └── skills/{inlove-design,supabase-inlove,pwa-push,release-check}/SKILL.md
├── docs/design-system.md             # Bản đầy đủ tài liệu này
├── public/
│   ├── icons/                        # icon PWA 192/512/maskable
│   └── sw.js                         # Service worker (push)
├── supabase/
│   └── migrations/0001_init.sql
├── src/
│   ├── app/
│   │   ├── layout.tsx                # Font, <AppShell>, metadata, viewport
│   │   ├── globals.css               # Tailwind @theme tokens
│   │   ├── manifest.ts               # PWA manifest (Next.js metadata route)
│   │   ├── (auth)/                   # Route group: chưa ghép đôi
│   │   │   ├── login/page.tsx
│   │   │   ├── invite/page.tsx       # Màn 5: tạo & chia sẻ link
│   │   │   └── join/[token]/page.tsx # Người kia mở link
│   │   ├── (app)/                    # Route group: đã ghép đôi (guard trong layout)
│   │   │   ├── layout.tsx            # Kiểm tra session + couple, provider realtime
│   │   │   ├── page.tsx              # Màn 1: Camera (trang chủ "/")
│   │   │   ├── history/page.tsx      # Màn 3: Lưới / Lịch
│   │   │   ├── photo/[id]/page.tsx   # Màn 2: Xem ảnh
│   │   │   ├── love/page.tsx         # Màn 4: Đếm ngày yêu
│   │   │   ├── memories/page.tsx
│   │   │   └── settings/page.tsx
│   │   ├── auth/callback/route.ts    # OAuth Google callback
│   │   └── api/
│   │       ├── push/route.ts         # Gửi Web Push
│   │       ├── widget/route.ts       # JSON cho Scriptable / KWGT
│   │       └── cron/reminders/route.ts
│   ├── components/
│   │   ├── ui/                       # Primitives (Phần 2.1)
│   │   └── layout/                   # Khung (Phần 2.2)
│   ├── features/
│   │   ├── locket/
│   │   │   ├── components/           # CameraView, PhotoViewer, ...
│   │   │   ├── hooks/                # useCamera, useRealtimePhotos, useReactions
│   │   │   ├── actions.ts            # Server Actions: sendPhoto, react, reply
│   │   │   ├── queries.ts            # Đọc dữ liệu phía server
│   │   │   └── types.ts
│   │   ├── love/       { components, lib/love-math.ts, love-math.test.ts }
│   │   ├── couple/     { components, actions.ts (createInvite, acceptInvite) }
│   │   ├── memories/   { components, actions.ts, queries.ts }
│   │   └── settings/   { components, actions.ts }
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts             # createBrowserClient
│   │   │   ├── server.ts             # createServerClient (cookies)
│   │   │   └── database.types.ts     # Sinh bằng supabase gen types
│   │   ├── image/compress.ts         # Nén WebP 1080px
│   │   ├── push/                     # VAPID helpers
│   │   └── utils/{cn.ts, time.ts}    # cn(), "2 phút trước"
│   └── proxy.ts                      # Next.js 16: refresh session Supabase, chặn route chưa đăng nhập
├── .env.example
├── next.config.ts
├── package.json
└── tsconfig.json                     # alias "@/*" -> "src/*"
```

### 3.1 Quy ước kiến trúc

| Chủ đề | Quy ước |
|---|---|
| **Server vs Client** | `page.tsx` & `layout.tsx` là **Server Component**, lấy dữ liệu ban đầu qua `queries.ts`. Chỉ phần tương tác (camera, realtime, animation) dùng `"use client"`, đặt càng sâu càng tốt. |
| **Ghi dữ liệu** | Dùng **Server Actions** trong `features/*/actions.ts` (validate bằng `zod`). Upload ảnh: client nén → upload thẳng Supabase Storage (signed upload) → gọi action `sendPhoto` lưu DB + gửi push. |
| **Realtime** | Hook `useRealtimePhotos(coupleId)` / `useReactions(photoId)` subscribe Supabase Realtime, đặt trong `(app)/layout.tsx` provider. |
| **Bảo vệ route** | `proxy.ts` refresh session; `(app)/layout.tsx` redirect về `/login` hoặc `/invite` nếu chưa ghép đôi. RLS ở DB là lớp bảo vệ cuối. |
| **Import** | Feature này **không import** nội bộ feature khác; dùng chung thì đưa xuống `components/ui` hoặc `lib`. |
| **Đặt tên** | Component `PascalCase.tsx`, hook `useXxx.ts`, mỗi file 1 component export named. |
| **Styling** | Tailwind + tokens; ghép class bằng `cn()` (clsx + tailwind-merge); biến thể bằng `class-variance-authority`. |
| **Test** | Vitest cho `lib` & `features/*/lib`; mỗi primitive có ít nhất 1 story trong trang `/design-preview` (chỉ bật ở dev). |

### 3.2 Thư viện dự kiến

`next@16`, `react@19`, `typescript`, `tailwindcss@4`, `@supabase/supabase-js`, `@supabase/ssr`, `framer-motion`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`, `zod`, `date-fns` (locale `vi`), `web-push`, `browser-image-compression`; dev: `vitest`, `@testing-library/react`, `eslint`, `prettier`.

---

## Phần 4 — Bước tiếp theo (sau khi bạn duyệt tài liệu này)

1. Khởi tạo project Next.js tại `d:\inlove` theo cấu trúc trên.
2. Ghi `docs/design-system.md`, `AGENTS.md`, `.agents/rules/design-system.md` và 4 skill.
3. Dựng toàn bộ `components/ui` + trang **`/design-preview`** hiển thị 5 màn hình tĩnh (dữ liệu giả) để bạn mở trên điện thoại kiểm tra — **chưa cần Supabase**.
4. Bạn duyệt preview → sang Phase 1 (Supabase, đăng nhập Google, link mời).

> [!IMPORTANT]
> Cần bạn xác nhận:
> 1. Font **Be Vietnam Pro** ổn không? (phương án khác: **Nunito** — tròn, dễ thương hơn)
> 2. Đồng ý chuyển sang bước 1–3 ở trên (bắt đầu tạo code trong `d:\inlove`)?
