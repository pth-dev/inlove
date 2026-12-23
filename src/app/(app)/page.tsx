import { Suspense } from "react";
import { redirect } from "next/navigation";
import { HomeShellSkeleton } from "@/components/layout/HomeShellSkeleton";
import { getAuthCoupleState } from "@/features/couple/queries";
import { LocketFeedWorkspace } from "@/features/locket/components/LocketFeedWorkspace";
import {
  getCoupleChatMessages,
  getCouplePhotos,
} from "@/features/locket/queries";
import type { LocketMember } from "@/features/locket/types";
import type { LoveMemberProfile } from "@/features/love/components/LoveHubSheet";
import {
  getCoupleBucketItems,
  getCoupleMilestones,
} from "@/features/memories/queries";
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

  const baseMembers: LocketMember[] = [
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

  // Chạy song song toàn bộ truy vấn dữ liệu + ký URL avatar trong cùng 1 nhịp Promise.all
  const [
    myAvatarUrl,
    partnerAvatarUrl,
    rawPhotos,
    chatMessages,
    milestones,
    bucketItems,
  ] = await Promise.all([
    resolveAvatarUrl(state.profile.avatar_url),
    resolveAvatarUrl(state.partner.avatar_url),
    getCouplePhotos(state.couple.id, baseMembers, 24),
    getCoupleChatMessages(state.couple.id, baseMembers, 60),
    getCoupleMilestones(state.couple.id),
    getCoupleBucketItems(state.couple.id),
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

  const photos = rawPhotos.map((p) => ({
    ...p,
    senderAvatar:
      p.senderId === currentUserProfile.id
        ? currentUserProfile.avatarUrl
        : partnerProfile.avatarUrl,
  }));

  const pairingCode = `INLOVE-${state.couple.widget_token.slice(0, 6).toUpperCase()}`;

  return (
    <LocketFeedWorkspace
      coupleId={state.couple.id}
      loveStartDate={state.couple.love_start_date}
      pairingCode={pairingCode}
      serverNowIso={new Date().toISOString()}
      currentUser={currentUserProfile}
      partner={partnerProfile}
      initialPhotos={photos}
      initialChatMessages={chatMessages}
      initialMilestones={milestones}
      initialBucketItems={bucketItems}
    />
  );
}

export default function AppHomePage() {
  return (
    <Suspense fallback={<HomeShellSkeleton />}>
      <CameraHomeLoader />
    </Suspense>
  );
}
