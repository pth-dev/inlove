import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout";
import { Spinner } from "@/components/ui";
import { getAuthCoupleState } from "@/features/couple/queries";
import { LocketFeedWorkspace } from "@/features/locket/components/LocketFeedWorkspace";
import {
  getCoupleChatMessages,
  getCouplePhotos,
} from "@/features/locket/queries";
import type { LocketMember } from "@/features/locket/types";
import type { LoveMemberProfile } from "@/features/love/components/LoveHubSheet";
import { getCoupleMilestones } from "@/features/memories/queries";
import { createClient } from "@/lib/supabase/server";

async function resolveAvatarUrl(
  rawUrl: string | null,
): Promise<string | null> {
  if (!rawUrl) return null;
  if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
    return rawUrl;
  }
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from("photos")
    .createSignedUrl(rawUrl, 60 * 60);
  return data?.signedUrl ?? null;
}

async function CameraHomeLoader() {
  const state = await getAuthCoupleState();

  if (!state.configured) {
    redirect("/design-preview");
  }

  if (!state.user) {
    redirect("/login");
  }

  if (
    state.memberCount < 2 ||
    !state.couple ||
    !state.profile ||
    !state.partner
  ) {
    redirect("/invite");
  }

  const [myAvatarUrl, partnerAvatarUrl] = await Promise.all([
    resolveAvatarUrl(state.profile.avatar_url),
    resolveAvatarUrl(state.partner.avatar_url),
  ]);

  const currentUserProfile: LoveMemberProfile = {
    id: state.profile.id,
    displayName: state.profile.nickname || state.profile.display_name,
    nickname: state.profile.nickname,
    avatarUrl: myAvatarUrl,
    birthday: state.profile.birthday,
  };

  const partnerProfile: LoveMemberProfile = {
    id: state.partner.id,
    displayName: state.partner.nickname || state.partner.display_name,
    nickname: state.partner.nickname,
    avatarUrl: partnerAvatarUrl,
    birthday: state.partner.birthday,
  };

  const members: LocketMember[] = [
    {
      id: currentUserProfile.id,
      displayName: currentUserProfile.displayName,
      avatarUrl: currentUserProfile.avatarUrl,
    },
    {
      id: partnerProfile.id,
      displayName: partnerProfile.displayName,
      avatarUrl: partnerProfile.avatarUrl,
    },
  ];

  const [photos, chatMessages, milestones] = await Promise.all([
    getCouplePhotos(state.couple.id, members, 60),
    getCoupleChatMessages(state.couple.id, members, 150),
    getCoupleMilestones(state.couple.id),
  ]);

  return (
    <LocketFeedWorkspace
      coupleId={state.couple.id}
      loveStartDate={state.couple.love_start_date}
      serverNowIso={new Date().toISOString()}
      currentUser={currentUserProfile}
      partner={partnerProfile}
      initialPhotos={photos}
      initialChatMessages={chatMessages}
      initialMilestones={milestones}
    />
  );
}

export default function AppHomePage() {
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
      <CameraHomeLoader />
    </Suspense>
  );
}
