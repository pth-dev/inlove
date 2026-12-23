import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LocketHeartIcon } from "@/components/icons/LocketIcons";
import { AppShell } from "@/components/layout";
import { Spinner } from "@/components/ui";
import { EmailAuthForm } from "@/features/couple/components/EmailAuthForm";
import { getAuthCoupleState } from "@/features/couple/queries";

async function LoginContent() {
  const state = await getAuthCoupleState();

  if (state.configured && state.user) {
    if (state.memberCount >= 2) {
      redirect("/");
    }
    redirect("/invite");
  }

  const configured = state.configured;

  return (
    <div className="flex h-full flex-col justify-between px-2 py-8">
      <div className="flex flex-1 flex-col items-center justify-center gap-8">
        {/* Biểu tượng kiểu Locket: khung vuông bo tròn vàng hổ phách + tim đen đặc */}
        <div className="flex flex-col items-center gap-3.5 text-center">
          <div className="flex size-[72px] items-center justify-center rounded-[22px] bg-accent text-accent-fg">
            <LocketHeartIcon className="size-9" />
          </div>
          <div className="space-y-1">
            <h1 className="text-[32px] font-extrabold leading-none tracking-tight text-text">
              Inlove
            </h1>
            <p className="text-body-sm text-text-muted">
              Ảnh thật từ người thương.
            </p>
          </div>
        </div>

        {!configured ? (
          <div className="w-full rounded-card bg-surface p-3.5 text-center text-caption text-text-muted">
            Chưa có biến môi trường Supabase trong{" "}
            <code className="text-text">.env.local</code>.
          </div>
        ) : null}

        <EmailAuthForm disabled={!configured} />
      </div>

      <p className="shrink-0 text-center text-[11px] text-text-subtle">
        Không gian riêng tư dành riêng cho hai người.
      </p>
    </div>
  );
}

export default function LoginPage() {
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
          <LoginContent />
        </Suspense>
      </AppShell>
    </div>
  );
}
