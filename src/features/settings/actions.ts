"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";

const pushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export async function savePushSubscriptionAction(input: unknown): Promise<{
  ok?: boolean;
  error?: string;
}> {
  const parsed = pushSubscriptionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Thông tin đăng ký thông báo không hợp lệ." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Vui lòng đăng nhập lại." };

  const { error } = await supabase
    .from("profiles")
    .update({
      push_subscription: parsed.data as unknown as Json,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  return { ok: true };
}

export async function clearPushSubscriptionAction(): Promise<{
  ok?: boolean;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Vui lòng đăng nhập lại." };

  const { error } = await supabase
    .from("profiles")
    .update({
      push_subscription: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  return { ok: true };
}
