"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { MilestoneItem } from "./types";

const createMilestoneSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên kỷ niệm")
    .max(120, "Tên kỷ niệm tối đa 120 ký tự"),
  description: z
    .string()
    .trim()
    .max(300, "Ghi chú tối đa 300 ký tự")
    .optional()
    .nullable(),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày kỷ niệm không hợp lệ"),
  coverPath: z.string().trim().max(300).optional().nullable(),
  isRecurring: z.boolean().optional().default(false),
});

export async function createMilestoneAction(input: {
  title: string;
  description?: string | null;
  eventDate: string;
  coverPath?: string | null;
  isRecurring?: boolean;
}): Promise<{ milestone?: MilestoneItem; error?: string }> {
  const parsed = createMilestoneSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Thông tin kỷ niệm không hợp lệ",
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

  const cleanCoverPath = parsed.data.coverPath?.trim() || null;
  if (cleanCoverPath && !cleanCoverPath.startsWith(`${profile.couple_id}/`)) {
    return { error: "Ảnh bìa kỷ niệm không hợp lệ." };
  }

  const { data: row, error } = await supabase
    .from("milestones")
    .insert({
      couple_id: profile.couple_id,
      title: parsed.data.title,
      description: parsed.data.description?.trim() || null,
      event_date: parsed.data.eventDate,
      cover_path: cleanCoverPath,
      is_recurring: parsed.data.isRecurring,
    })
    .select("*")
    .single();

  if (error || !row) {
    return { error: error?.message ?? "Không thể lưu kỷ niệm." };
  }

  let signedCoverUrl: string | null = null;
  if (row.cover_path) {
    const { data: signed } = await supabase.storage
      .from("photos")
      .createSignedUrl(row.cover_path, 60 * 60);
    signedCoverUrl = signed?.signedUrl ?? null;
  }

  revalidatePath("/");
  return {
    milestone: {
      id: row.id,
      coupleId: row.couple_id,
      title: row.title,
      description: row.description,
      eventDate: row.event_date,
      coverPath: row.cover_path ?? null,
      signedCoverUrl,
      isRecurring: row.is_recurring,
      createdAt: row.created_at,
    },
  };
}

export async function deleteMilestoneAction(
  milestoneId: string,
): Promise<{ ok?: boolean; error?: string }> {
  if (!z.string().uuid().safeParse(milestoneId).success) {
    return { error: "ID kỷ niệm không hợp lệ." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("milestones")
    .delete()
    .eq("id", milestoneId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  return { ok: true };
}
