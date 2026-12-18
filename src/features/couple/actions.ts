"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const tokenSchema = z
  .string()
  .trim()
  .min(4, "Link mời không hợp lệ")
  .max(64, "Link mời không hợp lệ");

export async function regenerateInviteAction(): Promise<{
  token?: string;
  error?: string;
}> {
  if (!isSupabaseConfigured()) {
    return { error: "Chưa cấu hình Supabase trong .env.local" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("regenerate_invite_token");

  if (error || !data) {
    return {
      error: error?.message ?? "Không thể tạo link mời mới. Vui lòng thử lại.",
    };
  }

  revalidatePath("/invite");
  return { token: data };
}

export async function acceptInviteAction(
  rawToken: string,
): Promise<{ coupleId?: string; error?: string }> {
  const parsed = tokenSchema.safeParse(rawToken);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Link mời không hợp lệ" };
  }

  if (!isSupabaseConfigured()) {
    return { error: "Chưa cấu hình Supabase trong .env.local" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invite", {
    p_token: parsed.data,
  });

  if (error || !data) {
    return { error: error?.message ?? "Không thể kết nối. Vui lòng thử lại." };
  }

  revalidatePath("/");
  revalidatePath("/invite");
  return { coupleId: data };
}

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
