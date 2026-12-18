import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout";
import { Spinner } from "@/components/ui";
import { JoinInviteCard } from "@/features/couple/components/JoinInviteCard";
import {
  getAuthCoupleState,
  getInvitePreview,
} from "@/features/couple/queries";

async function JoinContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [state, preview] = await Promise.all([
    getAuthCoupleState(),
    getInvitePreview(token),
  ]);

  if (!state.configured) {
    redirect("/login");
  }

  if (state.user && state.memberCount >= 2) {
    redirect("/");
  }

  return (
    <JoinInviteCard
      token={token}
      isValid={preview.isValid}
      inviterName={preview.inviterName}
      inviterAvatar={preview.inviterAvatar}
      isSignedIn={Boolean(state.user)}
      currentUserName={state.profile?.display_name ?? null}
    />
  );
}

export default function JoinPage({ params }: PageProps<"/join/[token]">) {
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
          <JoinContent params={params} />
        </Suspense>
      </AppShell>
    </div>
  );
}
