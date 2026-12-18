import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout";
import { Spinner } from "@/components/ui";
import { getAuthCoupleState } from "@/features/couple/queries";
import { HistoryClient } from "@/features/locket/components/HistoryClient";
import { getCouplePhotos } from "@/features/locket/queries";
import type { LocketMember } from "@/features/locket/types";

async function HistoryLoader() {
  const state = await getAuthCoupleState();

  if (!state.configured) {
    redirect("/design-preview");
  }
  if (!state.user) {
    redirect("/login");
  }
  if (state.memberCount < 2 || !state.couple || !state.profile || !state.partner) {
    redirect("/invite");
  }

  const members: LocketMember[] = [
    {
      id: state.profile.id,
      displayName: state.profile.nickname || state.profile.display_name,
      avatarUrl: state.profile.avatar_url,
    },
    {
      id: state.partner.id,
      displayName: state.partner.nickname || state.partner.display_name,
      avatarUrl: state.partner.avatar_url,
    },
  ];

  const photos = await getCouplePhotos(state.couple.id, members, 120);
  const now = photos.length > 0 ? new Date(photos[0].createdAt) : new Date();

  return (
    <HistoryClient
      photos={photos}
      initialYear={now.getFullYear()}
      initialMonth={now.getMonth()}
    />
  );
}

export default function HistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 h-dvh w-full overflow-hidden bg-bg">
          <AppShell className="items-center justify-center">
            <Spinner size="lg" />
          </AppShell>
        </div>
      }
    >
      <HistoryLoader />
    </Suspense>
  );
}
