"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const updateLoveDateSchema = z.object({
  loveStartDate: z
    .string()
    .regex(isoDateRegex, "Ngày bắt đầu yêu không hợp lệ"),
});

const updateProfileSchema = z.object({
  nickname: z
    .string()
    .trim()
    .max(40, "Biệt danh tối đa 40 ký tự")
    .optional()
    .nullable(),
  birthday: z
    .string()
    .regex(isoDateRegex, "Ngày sinh không hợp lệ")
    .optional()
    .nullable()
    .or(z.literal("")),
  avatarPath: z.string().trim().max(300).optional().nullable(),
});

export async function updateLoveStartDateAction(input: {
  loveStartDate: string;
}): Promise<{ loveStartDate?: string; error?: string }> {
  const parsed = updateLoveDateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Ngày bắt đầu yêu không hợp lệ",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Vui lòng đăng nhập lại." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("couple_id")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.couple_id) {
    return { error: "Bạn chưa kết nối cặp đôi." };
  }

  const { error } = await supabase
    .from("couples")
    .update({ love_start_date: parsed.data.loveStartDate })
    .eq("id", profile.couple_id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  return { loveStartDate: parsed.data.loveStartDate };
}

export async function updateMyProfileAction(input: {
  nickname?: string | null;
  birthday?: string | null;
  avatarPath?: string | null;
}): Promise<{
  nickname?: string | null;
  birthday?: string | null;
  signedAvatarUrl?: string | null;
  error?: string;
}> {
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Thông tin hồ sơ không hợp lệ",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Vui lòng đăng nhập lại." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("couple_id, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const cleanNickname = parsed.data.nickname?.trim() || null;
  const cleanBirthday = parsed.data.birthday?.trim() || null;

  const updatePayload: {
    nickname: string | null;
    birthday: string | null;
    avatar_url?: string | null;
    updated_at: string;
  } = {
    nickname: cleanNickname,
    birthday: cleanBirthday,
    updated_at: new Date().toISOString(),
  };

  let signedAvatarUrl: string | null | undefined;
  if (parsed.data.avatarPath) {
    if (
      profile?.couple_id &&
      !parsed.data.avatarPath.startsWith(`${profile.couple_id}/`)
    ) {
      return { error: "Đường dẫn ảnh đại diện không hợp lệ." };
    }
    updatePayload.avatar_url = parsed.data.avatarPath;
    const { data: signed } = await supabase.storage
      .from("photos")
      .createSignedUrl(parsed.data.avatarPath, 60 * 60);
    signedAvatarUrl = signed?.signedUrl ?? null;
  }

  const { error } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  return {
    nickname: cleanNickname,
    birthday: cleanBirthday,
    signedAvatarUrl,
  };
}
