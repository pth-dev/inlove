"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { EmojiStyle, Theme, type EmojiClickData } from "emoji-picker-react";
import { X } from "lucide-react";
import { IconButton, Spinner } from "@/components/ui";

const EmojiPicker = dynamic(() => import("emoji-picker-react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[360px] w-full items-center justify-center">
      <Spinner size="md" />
    </div>
  ),
});

export interface AppleEmojiPickerSheetProps {
  onSelect: (unifiedCode: string) => void;
  onClose: () => void;
}

export function AppleEmojiPickerSheet({
  onSelect,
  onClose,
}: AppleEmojiPickerSheetProps) {
  const handleEmojiClick = (data: EmojiClickData) => {
    if (data.unified) {
      onSelect(data.unified.toLowerCase());
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-overlay backdrop-blur-xs"
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 380, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-app overflow-hidden rounded-t-card border-t border-border bg-surface pb-safe shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <h2 className="text-body-sm font-bold text-text">Chọn biểu tượng</h2>
          <IconButton
            label="Đóng bảng chọn biểu tượng"
            variant="ghost"
            onClick={onClose}
            icon={<X className="size-5" strokeWidth={2} />}
          />
        </div>

        <div className="w-full px-2 pt-2">
          <EmojiPicker
            onEmojiClick={handleEmojiClick}
            emojiStyle={EmojiStyle.APPLE}
            theme={Theme.DARK}
            lazyLoadEmojis
            width="100%"
            height={360}
            searchPlaceholder="Tìm biểu tượng..."
            previewConfig={{ showPreview: false }}
            skinTonesDisabled={false}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
