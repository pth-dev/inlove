import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout";
import { Spinner } from "@/components/ui";
import { InviteLinkCard } from "@/features/couple/components/InviteLinkCard";
import { getAuthCoupleState } from "@/features/couple/queries";
import { createClient } from "@/lib/supabase/server";

async function InviteContent() {
  const state = await getAuthCoupleState();

  if (!state.configured || !state.user) {
    redirect("/login");
  }

  if (state.memberCount >= 2) {
    redirect("/");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_couple_invite");

  if (error || !data || data.length === 0) {
    throw new Error(error?.message ?? "Không thể khởi tạo link mời.");
  }

  const row = data[0];
  if (row.member_count >= 2 || !row.invite_token) {
    redirect("/");
  }

  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (vercelUrl ? `https://${vercelUrl}` : "http://localhost:3000");

  return (
    <InviteLinkCard
      displayName={state.profile?.display_name ?? "Bạn"}
      coupleId={row.couple_id}
      initialToken={row.invite_token}
      siteUrl={siteUrl}
    />
  );
}

export default function InvitePage() {
  return (
    <div className="fixed inset-0 h-dvh w-full overflow-hidden bg-bg">
      <AppShell>
        <Suspense
          fallback={
            <div className="flex h-full items-center justify-center">
              <Spinner size="lg" />
            </div>
          }
        >
          <InviteContent />
        </Suspense>
      </AppShell>
    </div>
  );
}
