"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Lock, LogIn, Mail, User, UserPlus } from "lucide-react";
import { Button, Input, SegmentedControl } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export interface EmailAuthFormProps {
  nextPath?: string;
  disabled?: boolean;
}

export function EmailAuthForm({
  nextPath = "/",
  disabled = false,
}: EmailAuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setError("Vui lòng nhập email hợp lệ và mật khẩu từ 6 ký tự.");
      return;
    }

    if (mode === "signup" && !displayName.trim()) {
      setError("Vui lòng nhập tên hiển thị của bạn.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              full_name: displayName.trim(),
            },
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          setLoading(false);
          return;
        }

        if (!data.session) {
          setError(
            "Tài khoản đã tạo nhưng chưa có phiên đăng nhập. Hãy tắt mục Confirm email trong Supabase Authentication -> Providers -> Email.",
          );
          setLoading(false);
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (signInError) {
          setError("Email hoặc mật khẩu chưa đúng.");
          setLoading(false);
          return;
        }
      }

      const target =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "/";
      router.replace(target);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể kết nối Supabase. Vui lòng thử lại.",
      );
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-2.5">
      <div className="flex justify-center">
        <SegmentedControl
          value={mode}
          onChange={(v) => {
            setMode(v);
            setError(null);
          }}
          options={[
            { value: "login", label: "Đăng nhập" },
            { value: "signup", label: "Tạo tài khoản" },
          ]}
        />
      </div>

      {mode === "signup" ? (
        <Input
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Tên của bạn (vd: Minh Anh)"
          autoComplete="name"
          disabled={disabled || loading}
          leftIcon={<User className="size-4" strokeWidth={2} />}
        />
      ) : null}

      <Input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        autoComplete="email"
        disabled={disabled || loading}
        leftIcon={<Mail className="size-4" strokeWidth={2} />}
      />

      <Input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Mật khẩu (tối thiểu 6 ký tự)"
        autoComplete={mode === "signup" ? "new-password" : "current-password"}
        disabled={disabled || loading}
        leftIcon={<Lock className="size-4" strokeWidth={2} />}
      />

      {error ? (
        <p className="text-center text-caption text-danger">{error}</p>
      ) : null}

      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={loading}
        disabled={disabled}
        icon={
          mode === "signup" ? (
            <UserPlus className="size-5" strokeWidth={2} />
          ) : (
            <LogIn className="size-5" strokeWidth={2} />
          )
        }
      >
        {mode === "signup" ? "Tạo tài khoản" : "Đăng nhập"}
      </Button>
    </form>
  );
}
