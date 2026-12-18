"use client";

import { useState } from "react";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export interface GoogleSignInButtonProps {
  nextPath?: string;
  label?: string;
  disabled?: boolean;
}

export function GoogleSignInButton({
  nextPath = "/",
  label = "Tiếp tục với Google",
  disabled = false,
}: GoogleSignInButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      if (nextPath && nextPath.startsWith("/")) {
        callbackUrl.searchParams.set("next", nextPath);
      }

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });

      if (oauthError) {
        setError(oauthError.message);
        setLoading(false);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể kết nối Google. Vui lòng thử lại.",
      );
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-2">
      <Button
        size="lg"
        fullWidth
        loading={loading}
        disabled={disabled}
        onClick={handleSignIn}
        icon={<LogIn className="size-5" strokeWidth={2} />}
      >
        {label}
      </Button>
      {error ? (
        <p className="text-center text-caption text-danger">{error}</p>
      ) : null}
    </div>
  );
}
