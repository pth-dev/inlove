import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Heart, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout";
import { Pill, Spinner } from "@/components/ui";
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
    <div className="flex h-full flex-col justify-between gap-4 py-6">
      <div className="flex shrink-0 flex-col items-center gap-2 text-center">
        <div className="flex items-center gap-1.5">
          <span className="text-title-lg font-extrabold tracking-tight text-text">
            Inlove
          </span>
          <Heart className="size-6 fill-love text-love" strokeWidth={2} />
        </div>
        <Pill
          tone="love"
          icon={<ShieldCheck className="size-3.5 text-love" strokeWidth={2} />}
        >
          Riêng tư chỉ dành cho 2 người
        </Pill>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4">
        <div className="space-y-1 text-center">
          <h1 className="text-title-lg text-text">
            Gửi khoảnh khắc cho người ấy
          </h1>
          <p className="text-body-sm text-text-muted">
            Chụp ảnh gửi tức thì kiểu Locket và đếm từng ngày bên nhau.
          </p>
        </div>

        {!configured ? (
          <div className="w-full rounded-card border border-accent/40 bg-surface p-3 text-center text-caption text-text-muted">
            Chưa có biến môi trường Supabase trong{" "}
            <code className="text-text">.env.local</code>. Hãy điền URL &amp;
            Anon Key rồi khởi động lại server.
          </div>
        ) : null}

        <EmailAuthForm disabled={!configured} />
      </div>

      <div className="flex shrink-0 justify-center">
        <Link
          href="/design-preview"
          className="text-caption font-medium text-text-muted hover:text-text"
        >
          Xem bản preview giao diện
        </Link>
      </div>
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
