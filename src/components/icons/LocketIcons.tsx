import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/** Ngôi nhà đặc chuẩn SF Symbols / Locket Dock */
export function LocketHomeIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M11.13 2.52a1.4 1.4 0 0 1 1.74 0l7.5 6.08c.4.32.63.81.63 1.32v9.18A1.9 1.9 0 0 1 19.1 21h-4.35a.75.75 0 0 1-.75-.75v-5.15a2 2 0 0 0-4 0v5.15a.75.75 0 0 1-.75.75H4.9A1.9 1.9 0 0 1 3 19.1V9.92c0-.51.23-1 .63-1.32l7.5-6.08Z" />
    </svg>
  );
}

/** Lịch bo tròn đặc chuẩn SF Symbols / Locket Dock */
export function LocketCalendarIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7 2.75a.9.9 0 0 1 .9.9V5h8.2V3.65a.9.9 0 0 1 1.8 0V5h.7A2.4 2.4 0 0 1 21 7.4v11.2A2.4 2.4 0 0 1 18.6 21H5.4A2.4 2.4 0 0 1 3 18.6V7.4A2.4 2.4 0 0 1 5.4 5h.7V3.65a.9.9 0 0 1 .9-.9ZM7.2 10.6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Zm4.8 0a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Zm4.8 0a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Zm-9.6 4.4a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Zm4.8 0a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z"
      />
    </svg>
  );
}

/** Bong bóng trò chuyện đặc chuẩn SF Symbols / Locket Dock */
export function LocketChatIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 3C6.8 3 2.75 6.66 2.75 11.2c0 2.02.82 3.87 2.18 5.29-.18 1.2-.85 2.55-1.57 3.35-.24.27-.09.71.27.74 1.65.14 3.5-.31 4.82-1.1 1.09.38 2.29.59 3.55.59 5.2 0 9.25-3.66 9.25-8.2S17.2 3 12 3Z" />
    </svg>
  );
}

/** Trái tim đặc bo mềm chuẩn Apple */
export function LocketHeartIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 20.6c-.34 0-.68-.12-.95-.35C6.1 16.05 2.75 12.92 2.75 8.95 2.75 5.83 5.16 3.5 8.15 3.5c1.63 0 3.12.74 3.85 1.95.73-1.21 2.22-1.95 3.85-1.95 2.99 0 5.4 2.33 5.4 5.45 0 3.97-3.35 7.1-8.3 11.3-.27.23-.61.35-.95.35Z" />
    </svg>
  );
}

/** Tia sét Flash đặc chuẩn Locket Camera */
export function LocketFlashIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M13.35 2.2a.75.75 0 0 0-1.36-.2L5.54 12.1a.9.9 0 0 0 .76 1.38h4.55l-.95 7.32a.75.75 0 0 0 1.36.52l7.2-10.42a.9.9 0 0 0-.74-1.41h-4.65l.28-7.29Z" />
    </svg>
  );
}

/** Biểu tượng Thư viện ảnh đậm bo tròn giống Locket */
export function LocketGalleryIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="3" y="4" width="18" height="16" rx="4" />
      <circle cx="9" cy="9.5" r="1.5" fill="currentColor" stroke="none" />
      <path d="M4.5 17.5 10 12.5l3.2 3 2.8-2.6 3.5 4.1" />
    </svg>
  );
}

/** Đổi camera trước/sau nét đậm bo tròn giống Locket */
export function LocketFlipIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.3 4.9L20 16" />
      <path d="M20 20v-4h-4" />
    </svg>
  );
}

/** Máy bay gửi đặc chuẩn iOS */
export function LocketSendIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M3.17 4.24a1.1 1.1 0 0 1 1.24-.22l16.2 7.1a1.1 1.1 0 0 1 0 2.01l-16.2 7.1a1.1 1.1 0 0 1-1.5-1.29l1.82-5.73a.8.8 0 0 1 .66-.55l6.86-.66-6.86-.66a.8.8 0 0 1-.66-.55L2.91 5.06a1.1 1.1 0 0 1 .26-.82Z" />
    </svg>
  );
}

/** Bookmark lưu kỷ niệm (hỗ trợ filled hoặc outline đậm) */
export function LocketBookmarkIcon({
  filled = false,
  ...props
}: IconProps & { filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M6.5 4.5A2 2 0 0 1 8.5 2.5h7a2 2 0 0 1 2 2v16.4a.6.6 0 0 1-.96.48L12 17.8l-4.54 3.58a.6.6 0 0 1-.96-.48V4.5Z" />
    </svg>
  );
}

/** Máy ảnh đặc chuẩn SF Symbols */
export function LocketCameraIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.1 4.2A2 2 0 0 1 10.8 3.2h2.4a2 2 0 0 1 1.7 1l.9 1.5h2.6A2.6 2.6 0 0 1 21 8.3v9.6a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 17.9V8.3a2.6 2.6 0 0 1 2.6-2.6h2.6l.9-1.5ZM12 9.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z"
      />
    </svg>
  );
}

/** Thùng rác đặc chuẩn SF Symbols */
export function LocketTrashIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M9.5 3a1.5 1.5 0 0 0-1.41 1H5a1 1 0 1 0 0 2h14a1 1 0 1 0 0-2h-3.09A1.5 1.5 0 0 0 14.5 3h-5ZM6 7.5h12l-.85 11.4A2.3 2.3 0 0 1 14.86 21H9.14a2.3 2.3 0 0 1-2.29-2.1L6 7.5Z" />
    </svg>
  );
}

/** Cây bút sửa đặc chuẩn SF Symbols */
export function LocketEditIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M16.86 3.49a2.4 2.4 0 0 1 3.4 3.4l-9.9 9.9a3 3 0 0 1-1.38.79l-3.65.91a.85.85 0 0 1-1.03-1.03l.91-3.65a3 3 0 0 1 .79-1.38l9.86-9.94Z" />
    </svg>
  );
}

/** Dấu đóng X đậm bo tròn */
export function LocketCloseIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" />
    </svg>
  );
}

/** Dấu cộng đậm bo tròn */
export function LocketPlusIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 5.5v13M5.5 12h13" />
    </svg>
  );
}

/** Mũi tên lên/xuống/trái/phải đậm bo tròn */
export function LocketChevronUpIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m6 14.5 6-6 6 6" />
    </svg>
  );
}

export function LocketChevronDownIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m6 9.5 6 6 6-6" />
    </svg>
  );
}

export function LocketChevronLeftIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m14.5 6-6 6 6 6" />
    </svg>
  );
}

export function LocketChevronRightIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m9.5 6 6 6-6 6" />
    </svg>
  );
}

/** Đăng xuất đậm bo tròn */
export function LocketLogoutIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M10 17l5-5-5-5" />
      <path d="M15 12H4" />
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
    </svg>
  );
}

/** Chụp lại / xoay đậm bo tròn */
export function LocketRotateIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9" />
      <path d="M4.5 4.5V9H9" />
    </svg>
  );
}

/** Nút thêm biểu tượng cảm xúc đậm bo tròn */
export function LocketSmilePlusIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 20a8 8 0 1 1 7.6-10.5" />
      <path d="M8.8 14.2a3.8 3.8 0 0 0 6.4 0" />
      <circle cx="9.2" cy="10.2" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.8" cy="10.2" r="1" fill="currentColor" stroke="none" />
      <path d="M19 14v6M16 17h6" />
    </svg>
  );
}

/** Hiện / ẩn mật khẩu đậm */
export function LocketEyeIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LocketEyeOffIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 4l16 16" />
      <path d="M9.9 5.7A9.5 9.5 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a15.4 15.4 0 0 1-3.1 3.9" />
      <path d="M6.2 7.5A15.4 15.4 0 0 0 2.5 12s3.5 6.5 9.5 6.5c1.5 0 2.9-.3 4.1-.9" />
    </svg>
  );
}

/** Dấu tích Check đậm */
export function LocketCheckIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/** Lặp lại hàng năm đậm */
export function LocketRepeatIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m17 3 3.5 3.5L17 10" />
      <path d="M3.5 11.5V10a3.5 3.5 0 0 1 3.5-3.5h13.5" />
      <path d="m7 21-3.5-3.5L7 14" />
      <path d="M20.5 12.5V14a3.5 3.5 0 0 1-3.5 3.5H3.5" />
    </svg>
  );
}

/** Sao chép & Chia sẻ đậm */
export function LocketCopyIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M9 3.5A2.5 2.5 0 0 0 6.5 6v9A2.5 2.5 0 0 0 9 17.5h8A2.5 2.5 0 0 0 19.5 15V6A2.5 2.5 0 0 0 17 3.5H9Z" />
      <path
        opacity="0.55"
        d="M5 8.5a1 1 0 0 0-1 1V18a3 3 0 0 0 3 3h7.5a1 1 0 1 0 0-2H7a1 1 0 0 1-1-1V9.5a1 1 0 0 0-1-1Z"
      />
    </svg>
  );
}

export function LocketShareIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 3v12" />
      <path d="m7.5 7.5 4.5-4.5 4.5 4.5" />
      <path d="M5 13v5a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18v-5" />
    </svg>
  );
}
