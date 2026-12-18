import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout";
import { Spinner } from "@/components/ui";
import { getAuthCoupleState } from "@/features/couple/queries";
import { PhotoViewerClient } from "@/features/locket/components/PhotoViewerClient";
import { getCouplePhotos, getPhotoDetail } from "@/features/locket/queries";
import type { LocketMember } from "@/features/locket/types";

async function PhotoViewerLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, state] = await Promise.all([params, getAuthCoupleState()]);

  if (!state.configured) {
    redirect("/design-preview");
  }
  if (!state.user) {
    redirect("/login");
  }
  if (state.memberCount < 2 || !state.couple || !state.profile || !state.partner) {
    redirect("/invite");
  }

  const currentUser: LocketMember = {
    id: state.profile.id,
    displayName: state.profile.nickname || state.profile.display_name,
    avatarUrl: state.profile.avatar_url,
  };

  const partner: LocketMember = {
    id: state.partner.id,
    displayName: state.partner.nickname || state.partner.display_name,
    avatarUrl: state.partner.avatar_url,
  };

  const members = [currentUser, partner];
  const [detail, allPhotos] = await Promise.all([
    getPhotoDetail(state.couple.id, id, members),
    getCouplePhotos(state.couple.id, members, 120),
  ]);

  if (!detail) {
    notFound();
  }

  const index = allPhotos.findIndex((p) => p.id === id);
  const prevPhotoId = index > 0 ? allPhotos[index - 1].id : null;
  const nextPhotoId =
    index >= 0 && index < allPhotos.length - 1 ? allPhotos[index + 1].id : null;

  const serverNowIso = new Date().toISOString();

  return (
    <PhotoViewerClient
      coupleId={state.couple.id}
      serverNowIso={serverNowIso}
      currentUser={currentUser}
      partner={partner}
      detail={detail}
      prevPhotoId={prevPhotoId}
      nextPhotoId={nextPhotoId}
    />
  );
}

export default function PhotoDetailPage({
  params,
}: PageProps<"/photo/[id]">) {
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
      <PhotoViewerLoader params={params} />
    </Suspense>
  );
}
