"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  LocketEyeIcon,
  LocketEyeOffIcon,
} from "@/components/icons/LocketIcons";
import { Button, Input } from "@/components/ui";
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
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setError("Nhập email hợp lệ và mật khẩu từ 6 ký tự.");
      return;
    }

    if (mode === "signup" && !displayName.trim()) {
      setError("Nhập tên hiển thị của bạn.");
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
            "Chưa có phiên đăng nhập. Hãy tắt Confirm email trong Supabase.",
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
          : "Không thể kết nối. Vui lòng thử lại.",
      );
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3">
      <AnimatePresence initial={false}>
        {mode === "signup" ? (
          <motion.div
            key="name-field"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="overflow-hidden"
          >
            <Input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Tên của bạn"
              autoComplete="name"
              disabled={disabled || loading}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        autoComplete="email"
        disabled={disabled || loading}
      />

      <Input
        type={showPassword ? "text" : "password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Mật khẩu"
        autoComplete={mode === "signup" ? "new-password" : "current-password"}
        disabled={disabled || loading}
        rightSlot={
          <button
            type="button"
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            onClick={() => setShowPassword((v) => !v)}
            className="flex size-8 items-center justify-center rounded-full text-text-muted hover:text-text cursor-pointer"
          >
            {showPassword ? (
              <LocketEyeOffIcon className="size-5" />
            ) : (
              <LocketEyeIcon className="size-5" />
            )}
          </button>
        }
      />

      {error ? (
        <p className="px-1 text-center text-caption text-danger">{error}</p>
      ) : null}

      <div className="pt-1">
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={loading}
          disabled={disabled}
        >
          {mode === "signup" ? "Tạo tài khoản" : "Đăng nhập"}
        </Button>
      </div>

      <p className="pt-2 text-center text-body-sm text-text-muted">
        {mode === "login" ? "Chưa có tài khoản? " : "Đã có tài khoản? "}
        <button
          type="button"
          onClick={() => {
            setMode((m) => (m === "login" ? "signup" : "login"));
            setError(null);
          }}
          className="font-bold text-accent hover:underline cursor-pointer"
        >
          {mode === "login" ? "Tạo tài khoản" : "Đăng nhập"}
        </button>
      </p>
    </form>
  );
}
