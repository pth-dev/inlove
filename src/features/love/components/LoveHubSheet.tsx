"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import {
  LocketCalendarIcon,
  LocketCameraIcon,
  LocketCheckIcon,
  LocketCloseIcon,
  LocketEditIcon,
  LocketGalleryIcon,
  LocketHeartIcon,
  LocketPlusIcon,
  LocketRepeatIcon,
  LocketTrashIcon,
} from "@/components/icons/LocketIcons";
import { AppShell, TopBar } from "@/components/layout";
import {
  Avatar,
  AvatarPair,
  Button,
  EmptyState,
  IconButton,
  Input,
  SegmentedControl,
} from "@/components/ui";
import {
  updateLoveStartDateAction,
  updateMyProfileAction,
} from "@/features/love/actions";
import {
  calculateAge,
  calculateLoveDuration,
  formatIsoDateVi,
  getMilestoneDelta,
  getNextMilestone,
  getZodiacFromIso,
} from "@/features/love/lib/love-math";
import { PushNotificationToggle } from "@/features/settings/components/PushNotificationToggle";
import { compressFileSquare } from "@/lib/image/compress";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";

export interface LoveMemberProfile {
  id: string;
  displayName: string;
  nickname: string | null;
  avatarUrl: string | null;
  birthday: string | null;
}

export interface LoveMilestoneView {
  id: string;
  coupleId: string;
  title: string;
  description: string | null;
  eventDate: string;
  coverPath: string | null;
  signedCoverUrl: string | null;
  isRecurring: boolean;
  createdAt: string;
}

export interface LocketPhotoPickItem {
  id: string;
  imagePath: string;
  signedUrl: string;
  caption: string | null;
  createdAt: string;
}

export interface LoveHubSheetProps {
  coupleId: string;
  loveStartDate: string;
  serverNowIso: string;
  currentUser: LoveMemberProfile;
  partner: LoveMemberProfile;
  milestones: LoveMilestoneView[];
  locketPhotos: LocketPhotoPickItem[];
  initialTab?: "counter" | "memories";
  onLoveDateUpdated: (nextDate: string) => void;
  onProfileUpdated: (patch: {
    nickname: string | null;
    birthday: string | null;
    avatarUrl?: string | null;
  }) => void;
  onCreateMilestone: (input: {
    title: string;
    description?: string | null;
    eventDate: string;
    coverPath?: string | null;
    isRecurring: boolean;
  }) => Promise<{ error?: string }>;
  onDeleteMilestone: (id: string) => Promise<void>;
  onClose: () => void;
}

function buildPersonMeta(
  birthday: string | null,
  now: Date,
): string | undefined {
  const age = calculateAge(birthday, now);
  const zodiac = getZodiacFromIso(birthday);
  if (age !== null && zodiac) return `${age} • ${zodiac}`;
  if (zodiac) return zodiac;
  if (age !== null) return `${age} tuổi`;
  return undefined;
}

export function LoveHubSheet({
  coupleId,
  loveStartDate,
  serverNowIso,
  currentUser,
  partner,
  milestones,
  locketPhotos,
  initialTab = "counter",
  onLoveDateUpdated,
  onProfileUpdated,
  onCreateMilestone,
  onDeleteMilestone,
  onClose,
}: LoveHubSheetProps) {
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [tab, setTab] = useState<"counter" | "memories">(initialTab);
  const [counterMode, setCounterMode] = useState<"days" | "clock">("days");
  const [editing, setEditing] = useState(false);

  const [nowMs, setNowMs] = useState<number>(() => Date.parse(serverNowIso));
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs((prev) => prev + 1000);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // State form chỉnh sửa ngày yêu & hồ sơ
  const [editLoveDate, setEditLoveDate] = useState(loveStartDate);
  const [editNickname, setEditNickname] = useState(
    currentUser.nickname ?? currentUser.displayName,
  );
  const [editBirthday, setEditBirthday] = useState(currentUser.birthday ?? "");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState(false);

  // State form thêm kỷ niệm
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [mTitle, setMTitle] = useState("");
  const [mDate, setMDate] = useState(serverNowIso.slice(0, 10));
  const [mDesc, setMDesc] = useState("");
  const [mCoverPath, setMCoverPath] = useState<string | null>(null);
  const [mRecurring, setMRecurring] = useState(true);
  const [savingMilestone, setSavingMilestone] = useState(false);
  const [milestoneError, setMilestoneError] = useState<string | null>(null);

  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);
  const duration = useMemo(
    () =>
      calculateLoveDuration(new Date(`${loveStartDate}T00:00:00`), nowDate),
    [loveStartDate, nowDate],
  );
  const standardNext = useMemo(
    () => getNextMilestone(duration.totalDays),
    [duration.totalDays],
  );

  const progressPercent = useMemo(() => {
    if (standardNext.targetDays <= 0) return 0;
    return Math.min(
      100,
      Math.max(4, Math.round((duration.totalDays / standardNext.targetDays) * 100)),
    );
  }, [duration.totalDays, standardNext.targetDays]);

  const upcomingBanner = useMemo(() => {
    let bestLabel = standardNext.label;
    let bestDays = standardNext.daysRemaining;

    for (const item of milestones) {
      const delta = getMilestoneDelta(item.eventDate, item.isRecurring, nowDate);
      if (
        (delta.status === "today" || delta.status === "upcoming") &&
        delta.days < bestDays
      ) {
        bestDays = delta.days;
        bestLabel = item.title;
      }
    }

    return {
      label: bestLabel,
      subtitle: bestDays === 0 ? "Hôm nay" : `Còn ${bestDays} ngày`,
    };
  }, [standardNext, milestones, nowDate]);

  const pad = (n: number) => String(n).padStart(2, "0");

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    if (info.offset.y > 90 || info.velocity.y > 500) {
      onClose();
    }
  };

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setEditError(null);
    setAvatarUploading(true);
    try {
      const compressed = await compressFileSquare(file, {
        maxSize: 512,
        quality: 0.84,
      });
      URL.revokeObjectURL(compressed.previewUrl);

      const supabase = createClient();
      const avatarPath = `${coupleId}/avatars/${currentUser.id}.${compressed.extension}`;
      const { error: uploadErr } = await supabase.storage
        .from("photos")
        .upload(avatarPath, compressed.blob, {
          contentType: compressed.contentType,
          upsert: true,
        });

      if (uploadErr) {
        setEditError(uploadErr.message);
        setAvatarUploading(false);
        return;
      }

      const res = await updateMyProfileAction({
        nickname: editNickname.trim() || null,
        birthday: editBirthday || null,
        avatarPath,
      });

      setAvatarUploading(false);
      if (res.error) {
        setEditError(res.error);
        return;
      }

      onProfileUpdated({
        nickname: res.nickname ?? null,
        birthday: res.birthday ?? null,
        avatarUrl: res.signedAvatarUrl ?? currentUser.avatarUrl,
      });
      setEditSuccess(true);
      window.setTimeout(() => setEditSuccess(false), 1600);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Không thể tải ảnh đại diện.",
      );
      setAvatarUploading(false);
    }
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    setEditError(null);
    setSavingEdit(true);

    const [dateRes, profRes] = await Promise.all([
      editLoveDate !== loveStartDate
        ? updateLoveStartDateAction({ loveStartDate: editLoveDate })
        : Promise.resolve<{ loveStartDate?: string; error?: string }>({
            loveStartDate,
          }),
      updateMyProfileAction({
        nickname: editNickname.trim() || null,
        birthday: editBirthday || null,
      }),
    ]);

    setSavingEdit(false);

    if (dateRes.error) {
      setEditError(dateRes.error);
      return;
    }
    if (profRes.error) {
      setEditError(profRes.error);
      return;
    }

    if (dateRes.loveStartDate && dateRes.loveStartDate !== loveStartDate) {
      onLoveDateUpdated(dateRes.loveStartDate);
    }
    onProfileUpdated({
      nickname: profRes.nickname ?? null,
      birthday: profRes.birthday ?? null,
    });

    setEditing(false);
  };

  const handleAddMilestoneSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim() || !mDate) {
      setMilestoneError("Vui lòng nhập tên và ngày kỷ niệm.");
      return;
    }
    setMilestoneError(null);
    setSavingMilestone(true);

    const res = await onCreateMilestone({
      title: mTitle.trim(),
      description: mDesc.trim() || null,
      eventDate: mDate,
      coverPath: mCoverPath,
      isRecurring: mRecurring,
    });

    setSavingMilestone(false);
    if (res.error) {
      setMilestoneError(res.error);
      return;
    }

    setMTitle("");
    setMDesc("");
    setMCoverPath(null);
    setShowAddMilestone(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: "100%" }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: "100%" }}
      transition={{ type: "spring", stiffness: 340, damping: 34, mass: 0.9 }}
      className="fixed inset-0 z-40 h-dvh w-full overflow-hidden bg-bg"
    >
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarChange}
        className="hidden"
      />

      <AppShell className="justify-between gap-2 px-4">
        <motion.div
          drag="y"
          dragConstraints={{ top: 0, bottom: 160 }}
          dragElastic={0.2}
          dragSnapToOrigin
          onDragEnd={handleDragEnd}
          className="flex shrink-0 flex-col gap-2"
        >
          <div className="flex justify-center pt-1 pb-0.5 cursor-grab active:cursor-grabbing">
            <span className="h-1 w-10 rounded-full bg-surface-2" />
          </div>

          <TopBar
            className="py-0.5"
            left={
              <IconButton
                label="Đóng"
                onClick={onClose}
                icon={<LocketCloseIcon className="size-5" />}
              />
            }
            center={
              <h1 className="text-title text-text">
                {editing ? "Hồ sơ" : "Inlove"}
              </h1>
            }
            right={
              <IconButton
                label={editing ? "Quay lại" : "Chỉnh sửa hồ sơ và ngày yêu"}
                variant={editing ? "love" : "surface"}
                onClick={() => {
                  setEditing((v) => !v);
                  setEditError(null);
                }}
                icon={<LocketEditIcon className="size-4" />}
              />
            }
          />

          {!editing ? (
            <div className="flex justify-center">
              <SegmentedControl
                value={tab}
                onChange={setTab}
                options={[
                  { value: "counter", label: "Đếm ngày" },
                  { value: "memories", label: "Kỷ niệm" },
                ]}
              />
            </div>
          ) : null}
        </motion.div>

        {/* ==================== FORM CHỈNH SỬA HỒ SƠ & NGÀY YÊU ==================== */}
        {editing ? (
          <form
            onSubmit={handleSaveEdit}
            className="flex min-h-0 flex-1 flex-col justify-between gap-3 py-2"
          >
            <div className="no-scrollbar flex flex-col gap-3 overflow-y-auto">
              <div className="flex flex-col items-center gap-2 py-2">
                <button
                  type="button"
                  disabled={avatarUploading}
                  onClick={() => avatarInputRef.current?.click()}
                  className="relative rounded-full transition-transform active:scale-95 cursor-pointer"
                >
                  <Avatar
                    src={currentUser.avatarUrl}
                    name={currentUser.nickname || currentUser.displayName}
                    size="xl"
                    ring="love"
                  />
                  <span className="absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-full bg-accent text-accent-fg">
                    <LocketCameraIcon className="size-4" />
                  </span>
                </button>
                <span className="text-caption text-text-muted">
                  {avatarUploading
                    ? "Đang tải ảnh đại diện..."
                    : editSuccess
                      ? "Đã cập nhật ảnh đại diện"
                      : "Chạm để đổi ảnh đại diện"}
                </span>
              </div>

              <label className="flex flex-col gap-1">
                <span className="px-2 text-caption font-semibold text-text-muted">
                  Ngày bắt đầu yêu
                </span>
                <Input
                  type="date"
                  value={editLoveDate}
                  onChange={(e) => setEditLoveDate(e.target.value)}
                  leftIcon={<LocketHeartIcon className="size-4 text-love" />}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="px-2 text-caption font-semibold text-text-muted">
                  Biệt danh của bạn
                </span>
                <Input
                  type="text"
                  maxLength={40}
                  value={editNickname}
                  onChange={(e) => setEditNickname(e.target.value)}
                  placeholder="Nhập biệt danh..."
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="px-2 text-caption font-semibold text-text-muted">
                  Ngày sinh
                </span>
                <Input
                  type="date"
                  value={editBirthday}
                  onChange={(e) => setEditBirthday(e.target.value)}
                  leftIcon={<LocketCalendarIcon className="size-4" />}
                />
              </label>

              <PushNotificationToggle />

              {editError ? (
                <p className="text-center text-caption text-danger">
                  {editError}
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-col gap-2">
              <Button
                type="submit"
                size="lg"
                fullWidth
                loading={savingEdit}
                icon={<LocketCheckIcon className="size-5" />}
              >
                Lưu thay đổi
              </Button>
            </div>
          </form>
        ) : tab === "counter" ? (
          /* ==================== TAB 1: THẺ ĐẾM NGÀY CHUẨN LOCKET WIDGET ==================== */
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 py-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() =>
                setCounterMode((m) => (m === "days" ? "clock" : "days"))
              }
              aria-label="Chạm để đổi giữa tổng số ngày và đồng hồ chi tiết"
              className="flex w-full flex-col items-center justify-between gap-6 rounded-[40px] bg-surface px-6 py-7 text-center cursor-pointer select-none"
            >
              <AvatarPair
                compact
                left={{
                  name: currentUser.nickname || currentUser.displayName,
                  src: currentUser.avatarUrl,
                  meta: buildPersonMeta(currentUser.birthday, nowDate),
                }}
                right={{
                  name: partner.nickname || partner.displayName,
                  src: partner.avatarUrl,
                  meta: buildPersonMeta(partner.birthday, nowDate),
                }}
              />

              {/* Quả cầu Sóng Nước InLove mượt mà theo tông Locket OLED */}
              <div className="relative flex size-52 shrink-0 flex-col items-center justify-center overflow-hidden rounded-full bg-bg">
                <div
                  aria-hidden="true"
                  style={{
                    top: `${Math.round((1 - Math.max(0.24, Math.min(0.76, progressPercent / 100))) * 100)}%`,
                  }}
                  className="pointer-events-none absolute inset-x-0 bottom-0 transition-[top] duration-700 ease-out"
                >
                  <div
                    className={cn(
                      "absolute -top-3.5 left-0 flex h-7 w-[200%]",
                      !prefersReducedMotion && "animate-wave-slow",
                    )}
                  >
                    <svg
                      viewBox="0 0 200 24"
                      preserveAspectRatio="none"
                      className="h-full w-1/2 fill-love/25"
                    >
                      <path d="M0 12 Q 25 2, 50 12 T 100 12 T 150 12 T 200 12 L 200 24 L 0 24 Z" />
                    </svg>
                    <svg
                      viewBox="0 0 200 24"
                      preserveAspectRatio="none"
                      className="h-full w-1/2 fill-love/25"
                    >
                      <path d="M0 12 Q 25 2, 50 12 T 100 12 T 150 12 T 200 12 L 200 24 L 0 24 Z" />
                    </svg>
                  </div>

                  <div
                    className={cn(
                      "absolute -top-2 left-0 flex h-7 w-[200%]",
                      !prefersReducedMotion && "animate-wave-fast",
                    )}
                  >
                    <svg
                      viewBox="0 0 200 24"
                      preserveAspectRatio="none"
                      className="h-full w-1/2 fill-love/45"
                    >
                      <path d="M0 12 Q 25 22, 50 12 T 100 12 T 150 12 T 200 12 L 200 24 L 0 24 Z" />
                    </svg>
                    <svg
                      viewBox="0 0 200 24"
                      preserveAspectRatio="none"
                      className="h-full w-1/2 fill-love/45"
                    >
                      <path d="M0 12 Q 25 22, 50 12 T 100 12 T 150 12 T 200 12 L 200 24 L 0 24 Z" />
                    </svg>
                  </div>

                  <div className="absolute inset-x-0 top-3 bottom-0 bg-gradient-to-b from-love/45 to-love/70" />
                </div>

                <div className="relative z-10 flex flex-col items-center justify-center px-3">
                  <AnimatePresence mode="wait" initial={false}>
                    {counterMode === "days" ? (
                      <motion.div
                        key="days"
                        initial={{ opacity: 0, y: 8, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.94 }}
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="flex flex-col items-center"
                      >
                        <span className="text-[64px] font-extrabold leading-none tracking-tighter text-text tabular-nums drop-shadow-sm">
                          {duration.totalDays}
                        </span>
                        <span className="mt-1.5 text-body-sm font-bold text-text/95">
                          ngày bên nhau
                        </span>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="clock"
                        initial={{ opacity: 0, y: 8, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.94 }}
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="flex flex-col items-center gap-1"
                      >
                        <span className="text-caption font-semibold text-text/85 tabular-nums">
                          {duration.years} năm · {duration.months} tháng ·{" "}
                          {duration.days} ngày
                        </span>
                        <span className="text-title-lg font-extrabold leading-none tracking-wider text-text tabular-nums drop-shadow-sm">
                          {pad(duration.hours)}:{pad(duration.minutes)}:
                          {pad(duration.seconds)}
                        </span>
                        <span className="text-[11px] font-semibold text-accent">
                          từng giây bên nhau
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Thanh tiến trình mảnh chuẩn iOS */}
              <div className="w-full space-y-2">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                  <div
                    style={{ width: `${progressPercent}%` }}
                    className="h-full rounded-full bg-accent transition-[width] duration-500"
                  />
                </div>
                <div className="flex items-center justify-between text-caption">
                  <span className="truncate font-semibold text-text">
                    {upcomingBanner.label}
                  </span>
                  <span className="shrink-0 font-bold text-text-muted tabular-nums">
                    {upcomingBanner.subtitle}
                  </span>
                </div>
              </div>
            </motion.button>

            <p className="text-caption text-text-subtle">
              Bên nhau từ {formatIsoDateVi(loveStartDate)} • Chạm thẻ để đổi đồng hồ
            </p>
          </div>
        ) : (
          /* ==================== TAB 2: KỶ NIỆM LOCKET CARD ==================== */
          <div className="flex min-h-0 flex-1 flex-col justify-between gap-2 py-1">
            {showAddMilestone ? (
              <form
                onSubmit={handleAddMilestoneSubmit}
                className="flex flex-col gap-2.5 rounded-card bg-surface p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-body-sm font-bold text-text">
                    Lưu cột mốc mới
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddMilestone(false)}
                    className="text-caption font-semibold text-text-muted hover:text-text cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>

                {locketPhotos.length > 0 ? (
                  <div className="space-y-1.5">
                    <span className="flex items-center gap-1.5 px-1 text-[11px] font-semibold text-text-muted">
                      <LocketGalleryIcon className="size-3.5" />
                      Chọn ảnh từ Locket
                    </span>
                    <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                      {locketPhotos.slice(0, 12).map((p) => {
                        const selected = mCoverPath === p.imagePath;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setMCoverPath(selected ? null : p.imagePath);
                              if (!selected) {
                                if (!mTitle.trim() && p.caption) {
                                  setMTitle(p.caption);
                                }
                                setMDate(p.createdAt.slice(0, 10));
                              }
                            }}
                            className={cn(
                              "relative size-14 shrink-0 overflow-hidden rounded-thumb transition-transform active:scale-95 cursor-pointer",
                              selected
                                ? "ring-2 ring-accent ring-offset-2 ring-offset-surface"
                                : "opacity-75 hover:opacity-100",
                            )}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.signedUrl}
                              alt={p.caption ?? "Ảnh Locket"}
                              className="size-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <Input
                  type="text"
                  maxLength={120}
                  value={mTitle}
                  onChange={(e) => setMTitle(e.target.value)}
                  placeholder="Tên kỷ niệm"
                  containerClassName="bg-surface-2"
                />

                <Input
                  type="date"
                  value={mDate}
                  onChange={(e) => setMDate(e.target.value)}
                  leftIcon={<LocketCalendarIcon className="size-4" />}
                  containerClassName="bg-surface-2"
                />

                <Input
                  type="text"
                  maxLength={300}
                  value={mDesc}
                  onChange={(e) => setMDesc(e.target.value)}
                  placeholder="Ghi chú ngắn (tùy chọn)"
                  containerClassName="bg-surface-2"
                />

                <button
                  type="button"
                  onClick={() => setMRecurring((v) => !v)}
                  className={cn(
                    "flex items-center justify-between rounded-full px-4 py-2.5 text-caption font-semibold transition-colors cursor-pointer",
                    mRecurring
                      ? "bg-surface-2 text-accent"
                      : "bg-bg text-text-muted",
                  )}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <LocketRepeatIcon className="size-3.5" />
                    Lặp lại hàng năm
                  </span>
                  <span>{mRecurring ? "Bật" : "Tắt"}</span>
                </button>

                {milestoneError ? (
                  <p className="text-center text-caption text-danger">
                    {milestoneError}
                  </p>
                ) : null}

                <Button type="submit" fullWidth loading={savingMilestone}>
                  Lưu kỷ niệm
                </Button>
              </form>
            ) : null}

            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto py-1">
              {milestones.length === 0 ? (
                <div className="flex h-full items-center justify-center">
                  <EmptyState
                    icon={<LocketCalendarIcon className="size-6" />}
                    title="Chưa có kỷ niệm nào"
                    description="Bấm nút lưu trên ảnh Locket hoặc thêm cột mốc đầu tiên của hai bạn."
                    className="border-0 bg-surface"
                  />
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {milestones.map((item) => {
                    const delta = getMilestoneDelta(
                      item.eventDate,
                      item.isRecurring,
                      nowDate,
                    );

                    if (item.signedCoverUrl) {
                      return (
                        <div
                          key={item.id}
                          className="relative aspect-[16/10] w-full overflow-hidden rounded-[32px] bg-surface"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.signedCoverUrl}
                            alt={item.title}
                            className="absolute inset-0 size-full object-cover"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-bg/85 via-bg/20 to-transparent" />

                          <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5">
                            <span
                              className={cn(
                                "rounded-full px-3 py-1 text-[11px] font-bold backdrop-blur-md tabular-nums",
                                delta.status === "upcoming" ||
                                  delta.status === "today"
                                  ? "bg-accent text-accent-fg"
                                  : "bg-overlay text-text",
                              )}
                            >
                              {delta.label}
                            </span>
                            {item.isRecurring ? (
                              <span
                                className="flex size-6 items-center justify-center rounded-full bg-overlay text-text backdrop-blur-md"
                                aria-label="Lặp hàng năm"
                              >
                                <LocketRepeatIcon className="size-3" />
                              </span>
                            ) : null}
                          </div>

                          <div className="absolute top-3 right-3">
                            <IconButton
                              label="Xóa kỷ niệm"
                              variant="overlay"
                              onClick={() => void onDeleteMilestone(item.id)}
                              icon={<LocketTrashIcon className="size-4" />}
                            />
                          </div>

                          <div className="absolute inset-x-4 bottom-3.5">
                            <p className="truncate text-body font-bold text-text">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-caption text-text/80 tabular-nums">
                              {formatIsoDateVi(item.eventDate)}
                              {item.description ? ` • ${item.description}` : ""}
                            </p>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-card bg-surface px-4 py-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-body-sm font-bold text-text">
                              {item.title}
                            </p>
                            {item.isRecurring ? (
                              <LocketRepeatIcon className="size-3.5 shrink-0 text-accent" />
                            ) : null}
                          </div>
                          {item.description ? (
                            <p className="mt-0.5 truncate text-caption text-text-muted">
                              {item.description}
                            </p>
                          ) : null}
                          <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                            <span className="text-text-muted tabular-nums">
                              {formatIsoDateVi(item.eventDate)}
                            </span>
                            <span
                              className={cn(
                                "font-bold tabular-nums",
                                delta.status === "upcoming" ||
                                  delta.status === "today"
                                  ? "text-accent"
                                  : "text-text-muted",
                              )}
                            >
                              • {delta.label}
                            </span>
                          </div>
                        </div>

                        <IconButton
                          label="Xóa kỷ niệm"
                          variant="ghost"
                          onClick={() => void onDeleteMilestone(item.id)}
                          icon={
                            <LocketTrashIcon className="size-4 text-text-muted hover:text-danger" />
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {!showAddMilestone ? (
              <div className="flex shrink-0 justify-center pt-1">
                <Button
                  size="md"
                  onClick={() => setShowAddMilestone(true)}
                  icon={<LocketPlusIcon className="size-4" />}
                >
                  Thêm kỷ niệm
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </AppShell>
    </motion.div>
  );
}
