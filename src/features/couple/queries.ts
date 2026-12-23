import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Database } from "@/lib/supabase/database.types";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type CoupleRow = Database["public"]["Tables"]["couples"]["Row"];

export type AuthCoupleState =
  | { configured: false }
  | {
      configured: true;
      user: null;
      profile: null;
      partner: null;
      couple: null;
      memberCount: 0;
    }
  | {
      configured: true;
      user: { id: string; email: string | null };
      profile: ProfileRow | null;
      partner: ProfileRow | null;
      couple: CoupleRow | null;
      memberCount: number;
    };

export async function getAuthCoupleState(): Promise<AuthCoupleState> {
  if (!isSupabaseConfigured()) {
    return { configured: false };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      configured: true,
      user: null,
      profile: null,
      partner: null,
      couple: null,
      memberCount: 0,
    };
  }

  // Tận dụng RLS (profiles_select_self_or_partner & couples_select_member)
  // để tải song song cả couple và 2 hồ sơ thành viên trong đúng 1 vòng gọi mạng.
  const [{ data: couple }, { data: members }] = await Promise.all([
    supabase.from("couples").select("*").maybeSingle(),
    supabase.from("profiles").select("*"),
  ]);

  const list = members ?? [];
  const profile = list.find((m) => m.id === user.id) ?? null;

  if (!profile?.couple_id) {
    return {
      configured: true,
      user: { id: user.id, email: user.email ?? null },
      profile,
      partner: null,
      couple: null,
      memberCount: 0,
    };
  }

  const coupleMembers = list.filter((m) => m.couple_id === profile.couple_id);
  const partner = coupleMembers.find((m) => m.id !== user.id) ?? null;

  return {
    configured: true,
    user: { id: user.id, email: user.email ?? null },
    profile,
    partner,
    couple: couple ?? null,
    memberCount: coupleMembers.length,
  };
}

export interface InvitePreview {
  inviterName: string | null;
  inviterAvatar: string | null;
  isValid: boolean;
}

export async function getInvitePreview(token: string): Promise<InvitePreview> {
  if (!isSupabaseConfigured()) {
    return { inviterName: null, inviterAvatar: null, isValid: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_invite_preview", {
    p_token: token,
  });

  if (error || !data || data.length === 0) {
    return { inviterName: null, inviterAvatar: null, isValid: false };
  }

  const row = data[0];
  return {
    inviterName: row.inviter_name,
    inviterAvatar: row.inviter_avatar,
    isValid: Boolean(row.is_valid),
  };
}
