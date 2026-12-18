import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";

export function formatRelativeTimeVi(isoDate: string, nowMs: number): string {
  const targetMs = Date.parse(isoDate);
  if (Number.isNaN(targetMs)) return "";

  const diffSec = Math.max(0, Math.floor((nowMs - targetMs) / 1000));
  if (diffSec < 45) return "Vừa xong";

  return formatDistanceToNow(new Date(targetMs), {
    addSuffix: true,
    locale: vi,
  });
}
