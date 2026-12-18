"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { motion, type PanInfo } from "framer-motion";
import {
  Calendar,
  Camera,
  Check,
  Heart,
  Image as ImageIcon,
  Pencil,
  Plus,
  Repeat,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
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
import { LoveWaveOrb } from "@/features/love/components/LoveWaveOrb";
import { PushNotificationToggle } from "@/features/settings/components/PushNotificationToggle";
import {
  calculateAge,
  calculateLoveDuration,
  formatIsoDateVi,
  getMilestoneDelta,
  getNextMilestone,
  getZodiacFromIso,
} from "@/features/love/lib/love-math";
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
  const [tab, setTab] = useState<"counter" | "memories">(initialTab);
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

  // State form thêm kỷ niệm (có chọn ảnh trực tiếp từ kho Locket)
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

  // Tiến trình tới mốc kỷ niệm tiếp theo để điều chỉnh mực sóng nước
  const orbProgress = useMemo(() => {
    if (standardNext.targetDays <= 0) return 0.35;
    return Math.min(1, duration.totalDays / standardNext.targetDays);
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
      subtitle: bestDays === 0 ? "Chính là hôm nay" : `Còn ${bestDays} ngày`,
    };
  }, [standardNext, milestones, nowDate]);

  // Nền ambient mờ dịu lấy từ ảnh Locket mới nhất của 2 người
  const ambientBackdropUrl = locketPhotos[0]?.signedUrl ?? null;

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
      {/* Nền ambient mờ ấm áp lấy từ ảnh Locket mới nhất của hai bạn */}
      {ambientBackdropUrl ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ambientBackdropUrl}
            alt=""
            className="size-full scale-125 object-cover opacity-25 blur-3xl"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-bg/70 via-bg/80 to-bg" />
        </div>
      ) : null}

      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarChange}
        className="hidden"
      />

      <AppShell className="relative z-10 justify-between gap-2 bg-transparent px-4">
        {/* Thanh grabber kéo xuống để đóng chuẩn iOS */}
        <motion.div
          drag="y"
          dragConstraints={{ top: 0, bottom: 160 }}
          dragElastic={0.2}
          dragSnapToOrigin
          onDragEnd={handleDragEnd}
          className="flex shrink-0 flex-col gap-2"
        >
          <div className="flex justify-center pt-1 pb-0.5 cursor-grab active:cursor-grabbing">
            <span className="h-1 w-10 rounded-full bg-text/25" />
          </div>

          <TopBar
            className="py-0.5"
            left={
              <IconButton
                label="Đóng đếm ngày yêu"
                onClick={onClose}
                icon={<X className="size-5" strokeWidth={2} />}
              />
            }
            center={
              <h1 className="text-title text-text">
                {editing ? "Hồ sơ của bạn" : "Inlove"}
              </h1>
            }
            right={
              <IconButton
                label={editing ? "Quay lại" : "Chỉnh ngày yêu và hồ sơ"}
                variant={editing ? "love" : "surface"}
                onClick={() => {
                  setEditing((v) => !v);
                  setEditError(null);
                }}
                icon={<Pencil className="size-4" strokeWidth={2} />}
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
                  <span className="absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-full bg-accent text-accent-fg shadow-glow-accent">
                    <Camera className="size-4" strokeWidth={2} />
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
                  leftIcon={<Heart className="size-4 text-love" />}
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
                  leftIcon={<User className="size-4" />}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="px-2 text-caption font-semibold text-text-muted">
                  Ngày sinh (tự tính tuổi &amp; cung hoàng đạo)
                </span>
                <Input
                  type="date"
                  value={editBirthday}
                  onChange={(e) => setEditBirthday(e.target.value)}
                  leftIcon={<Calendar className="size-4" />}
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
                icon={<Check className="size-5" strokeWidth={2} />}
              >
                Lưu thay đổi
              </Button>
            </div>
          </form>
        ) : tab === "counter" ? (
          /* ==================== TAB 1: ĐẾM NGÀY YÊU CHUẨN INLOVE (KHÔNG BOX DASHBOARD) ==================== */
          <div className="flex min-h-0 flex-1 flex-col items-center justify-between py-2">
            <AvatarPair
              compact
              className="shrink-0"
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

            {/* Quả cầu sóng nước dập dềnh — chạm để đổi sang đồng hồ từng giây */}
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3">
              <LoveWaveOrb duration={duration} progress={orbProgress} />
              <span className="text-[11px] font-medium text-text-muted/80">
                Chạm quả cầu để xem đồng hồ từng giây
              </span>
            </div>

            {/* Footer thanh thoát — không đóng viền cứng SaaS */}
            <div className="flex w-full shrink-0 flex-col items-center gap-2 pb-1">
              <div className="flex w-full items-center justify-between gap-3 rounded-full bg-text/[0.06] px-4 py-2.5 backdrop-blur-md">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Sparkles
                    className="size-4 shrink-0 text-accent"
                    strokeWidth={2}
                  />
                  <span className="truncate text-caption font-semibold text-text">
                    {upcomingBanner.label}
                  </span>
                </div>
                <span className="shrink-0 text-caption font-bold text-accent tabular-nums">
                  {upcomingBanner.subtitle}
                </span>
              </div>

              <p className="text-[11px] text-text-muted/70">
                Bên nhau từ {formatIsoDateVi(loveStartDate)}
              </p>
            </div>
          </div>
        ) : (
          /* ==================== TAB 2: KỶ NIỆM PHOTO SCRAPBOOK ==================== */
          <div className="flex min-h-0 flex-1 flex-col justify-between gap-2 py-1">
            {showAddMilestone ? (
              <form
                onSubmit={handleAddMilestoneSubmit}
                className="flex flex-col gap-2.5 rounded-card bg-text/[0.06] p-3.5 backdrop-blur-md"
              >
                <div className="flex items-center justify-between">
                  <p className="text-body-sm font-bold text-text">
                    Lưu cột mốc mới
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddMilestone(false)}
                    className="text-caption text-text-muted hover:text-text cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>

                {/* Chọn ảnh nhanh từ kho Locket */}
                {locketPhotos.length > 0 ? (
                  <div className="space-y-1.5">
                    <span className="flex items-center gap-1.5 px-1 text-[11px] font-semibold text-text-muted">
                      <ImageIcon className="size-3.5" strokeWidth={2} />
                      Chọn ảnh từ Locket (tùy chọn)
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
                                ? "ring-2 ring-accent ring-offset-2 ring-offset-bg"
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
                  placeholder="Tên kỷ niệm (vd: Chuyến đi Đà Lạt)"
                />

                <Input
                  type="date"
                  value={mDate}
                  onChange={(e) => setMDate(e.target.value)}
                  leftIcon={<Calendar className="size-4" />}
                />

                <Input
                  type="text"
                  maxLength={300}
                  value={mDesc}
                  onChange={(e) => setMDesc(e.target.value)}
                  placeholder="Ghi chú ngắn (tùy chọn)"
                />

                <button
                  type="button"
                  onClick={() => setMRecurring((v) => !v)}
                  className={cn(
                    "flex items-center justify-between rounded-full px-4 py-2 text-caption font-semibold transition-colors cursor-pointer",
                    mRecurring
                      ? "bg-love-soft text-love"
                      : "bg-bg/60 text-text-muted",
                  )}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Repeat className="size-3.5" strokeWidth={2} />
                    Lặp lại hàng năm (đếm ngược)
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
                    icon={<Calendar className="size-6" strokeWidth={2} />}
                    title="Chưa có kỷ niệm nào"
                    description="Chạm nút lưu trên ảnh Locket hoặc thêm cột mốc đầu tiên của hai bạn."
                    className="border-0 bg-text/[0.04]"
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
                      /* Thẻ ảnh Scrapbook lớn 16:10 (Apple Photos style) */
                      return (
                        <div
                          key={item.id}
                          className="relative aspect-[16/10] w-full overflow-hidden rounded-card bg-surface"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.signedCoverUrl}
                            alt={item.title}
                            className="absolute inset-0 size-full object-cover"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-bg/90 via-bg/25 to-transparent" />

                          <div className="absolute top-3 left-3 flex items-center gap-1.5">
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-md tabular-nums",
                                delta.status === "today"
                                  ? "bg-love text-text"
                                  : delta.status === "upcoming"
                                    ? "bg-accent text-accent-fg"
                                    : "bg-overlay text-text",
                              )}
                            >
                              {delta.label}
                            </span>
                            {item.isRecurring ? (
                              <span
                                className="flex size-6 items-center justify-center rounded-full bg-overlay text-love backdrop-blur-md"
                                aria-label="Lặp hàng năm"
                              >
                                <Repeat className="size-3" strokeWidth={2.5} />
                              </span>
                            ) : null}
                          </div>

                          <div className="absolute top-2.5 right-2.5">
                            <IconButton
                              label="Xóa kỷ niệm"
                              variant="overlay"
                              onClick={() => void onDeleteMilestone(item.id)}
                              icon={
                                <Trash2 className="size-4" strokeWidth={2} />
                              }
                            />
                          </div>

                          <div className="absolute inset-x-4 bottom-3.5">
                            <p className="truncate text-body font-bold text-text drop-shadow-sm">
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

                    /* Thẻ kỷ niệm không có ảnh bìa (tối giản không viền cứng) */
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-card bg-text/[0.06] px-4 py-3.5 backdrop-blur-md"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-body-sm font-bold text-text">
                              {item.title}
                            </p>
                            {item.isRecurring ? (
                              <Repeat
                                className="size-3.5 shrink-0 text-love"
                                strokeWidth={2}
                                aria-label="Lặp hàng năm"
                              />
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
                                delta.status === "today"
                                  ? "text-love"
                                  : delta.status === "upcoming"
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
                            <Trash2
                              className="size-4 text-text-muted hover:text-danger"
                              strokeWidth={2}
                            />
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
                  icon={<Plus className="size-4" strokeWidth={2.2} />}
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
