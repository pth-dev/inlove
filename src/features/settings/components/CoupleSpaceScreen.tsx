"use client";

import { useState, type FormEvent } from "react";
import { Check, Copy, LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { Button, Input } from "@/components/ui";
import { signOutAction } from "@/features/couple/actions";
import type { LocketPhotoItem } from "@/features/locket/types";
import {
  updateLoveStartDateAction,
  updateMyProfileAction,
} from "@/features/love/actions";
import type { LoveMemberProfile } from "@/features/love/components/LoveHubSheet";
import { formatIsoDateVi } from "@/features/love/lib/love-math";
import { PushNotificationToggle } from "@/features/settings/components/PushNotificationToggle";

export interface CoupleSpaceScreenProps {
  coupleId: string;
  loveStartDate: string;
  loveDays: number;
  pairingCode: string;
  currentUser: LoveMemberProfile;
  latestPhoto: LocketPhotoItem | null;
  onLoveDateUpdated: (nextDate: string) => void;
  onProfileUpdated: (patch: {
    nickname: string | null;
    birthday: string | null;
  }) => void;
  onOpenMoments: () => void;
}

export function CoupleSpaceScreen({
  loveStartDate,
  loveDays,
  pairingCode,
  currentUser,
  latestPhoto,
  onLoveDateUpdated,
  onProfileUpdated,
  onOpenMoments,
}: CoupleSpaceScreenProps) {
  const { theme, toggleTheme } = useTheme();
  const [copiedCode, setCopiedCode] = useState(false);

  const [editDate, setEditDate] = useState(loveStartDate);
  const [editNickname, setEditNickname] = useState(
    currentUser.nickname ?? currentUser.displayName,
  );
  const [editBirthday, setEditBirthday] = useState(currentUser.birthday ?? "");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleCopyCode = () => {
    setCopiedCode(true);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(pairingCode);
    }
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);

    const [dateRes, profileRes] = await Promise.all([
      editDate !== loveStartDate
        ? updateLoveStartDateAction({ loveStartDate: editDate })
        : Promise.resolve({ ok: true as const }),
      updateMyProfileAction({
        nickname: editNickname.trim() || null,
        birthday: editBirthday || null,
      }),
    ]);

    setSaving(false);
    if ("error" in dateRes && dateRes.error) {
      setStatusMsg(dateRes.error);
      return;
    }
    if (profileRes.error) {
      setStatusMsg(profileRes.error);
      return;
    }

    if (editDate !== loveStartDate) {
      onLoveDateUpdated(editDate);
    }
    onProfileUpdated({
      nickname: editNickname.trim() || null,
      birthday: editBirthday || null,
    });
    setStatusMsg("Đã lưu thay đổi cho không gian đôi.");
  };

  return (
    <div className="no-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto pb-2">
      <h1 className="text-title font-bold text-ink">Không gian đôi</h1>

      {/* 1. Xem trước Widget 4×2 kết hợp ảnh Locket + số ngày yêu */}
      <section className="space-y-1.5">
        <p className="text-caption font-medium text-ink-sec">
          Xem trước Tiện ích 4×2 màn hình chính
        </p>
        <button
          type="button"
          onClick={onOpenMoments}
          className="grid w-full grid-cols-12 items-center gap-3 rounded-card border border-line bg-surface p-3 text-left transition-colors hover:border-line-strong cursor-pointer"
        >
          <div className="col-span-5 aspect-square overflow-hidden rounded-[18px] border border-line bg-surface-high">
            {latestPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={latestPhoto.signedUrl}
                alt={latestPhoto.caption ?? "Ảnh mới nhất"}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-caption text-ink-tert">
                Chưa có ảnh
              </div>
            )}
          </div>
          <div className="col-span-7 min-w-0 space-y-1">
            <p className="text-caption font-semibold text-primary tabular-nums">
              {loveDays} ngày bên nhau
            </p>
            <p className="line-clamp-2 text-body-sm font-semibold text-ink">
              {latestPhoto?.caption ?? "Chạm để mở khoảnh khắc gần nhất"}
            </p>
            <p className="truncate text-caption text-ink-tert">
              {latestPhoto
                ? latestPhoto.senderName
                : `Từ ${formatIsoDateVi(loveStartDate)}`}
            </p>
          </div>
        </button>
      </section>

      {/* 2. Chuyển đổi Dark (#171413) / Light (#FAF8F5) */}
      <section className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-4">
        <div className="min-w-0">
          <p className="text-body-sm font-semibold text-ink">
            Màu nền ứng dụng
          </p>
          <p className="text-caption text-ink-sec">
            {theme === "dark"
              ? "Tối ấm Espresso"
              : "Giấy ấm Linen"}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border border-line-strong bg-surface-high px-3.5 text-caption font-semibold text-ink transition-transform active:scale-95 cursor-pointer"
        >
          {theme === "dark" ? (
            <>
              <Sun className="size-4 text-ink-sec" strokeWidth={2} />
              <span>Chuyển Sáng</span>
            </>
          ) : (
            <>
              <Moon className="size-4 text-ink-sec" strokeWidth={2} />
              <span>Chuyển Tối</span>
            </>
          )}
        </button>
      </section>

      {/* 3. Mã ghép đôi (--brand-secondary) */}
      <section className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-4">
        <div className="min-w-0">
          <p className="text-body-sm font-semibold text-ink">Mã không gian</p>
          <p className="text-caption text-ink-sec">
            Mã nhận diện riêng của hai đứa
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-secondary-soft px-3.5 text-caption font-bold tracking-wider text-secondary transition-transform active:scale-95 cursor-pointer"
        >
          {copiedCode ? (
            <Check className="size-3.5" strokeWidth={2.5} />
          ) : (
            <Copy className="size-3.5" strokeWidth={2} />
          )}
          <span>{copiedCode ? "Đã chép" : pairingCode}</span>
        </button>
      </section>

      {/* 4. Chỉnh ngày bắt đầu yêu & hồ sơ */}
      <form
        onSubmit={(e) => void handleSaveSettings(e)}
        className="space-y-3 rounded-card border border-line bg-surface p-4"
      >
        <p className="text-body-sm font-semibold text-ink">
          Ngày bắt đầu yêu &amp; hồ sơ
        </p>

        <div className="space-y-1">
          <label
            htmlFor="space-love-date"
            className="text-caption font-medium text-ink-sec"
          >
            Ngày bắt đầu yêu
          </label>
          <Input
            id="space-love-date"
            type="date"
            value={editDate}
            onChange={(e) => setEditDate(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="space-nickname"
            className="text-caption font-medium text-ink-sec"
          >
            Biệt danh hiển thị
          </label>
          <Input
            id="space-nickname"
            value={editNickname}
            onChange={(e) => setEditNickname(e.target.value)}
            placeholder="Tên thân mật của bạn"
            maxLength={40}
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="space-birthday"
            className="text-caption font-medium text-ink-sec"
          >
            Ngày sinh nhật
          </label>
          <Input
            id="space-birthday"
            type="date"
            value={editBirthday}
            onChange={(e) => setEditBirthday(e.target.value)}
          />
        </div>

        {statusMsg ? (
          <p className="text-caption font-medium text-primary">{statusMsg}</p>
        ) : null}

        <Button type="submit" fullWidth loading={saving}>
          Lưu thay đổi
        </Button>
      </form>

      {/* 5. Web Push Toggle */}
      <PushNotificationToggle />

      {/* 6. Đăng xuất */}
      <form action={signOutAction}>
        <Button
          type="submit"
          variant="secondary"
          fullWidth
          icon={<LogOut className="size-4" strokeWidth={2} />}
        >
          Đăng xuất tài khoản
        </Button>
      </form>
    </div>
  );
}
