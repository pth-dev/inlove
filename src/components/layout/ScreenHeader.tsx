import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { TopBar } from "@/components/layout/TopBar";

export interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
  className?: string;
}

export function ScreenHeader({
  title,
  onBack,
  right,
  className,
}: ScreenHeaderProps) {
  return (
    <TopBar
      className={className}
      left={
        onBack ? (
          <IconButton
            label="Quay lại"
            onClick={onBack}
            icon={<ChevronLeft className="size-6" strokeWidth={2} />}
          />
        ) : null
      }
      center={<h1 className="text-title text-text">{title}</h1>}
      right={right}
    />
  );
}
