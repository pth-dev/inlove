import { differenceInCalendarDays, intervalToDuration } from "date-fns";

export interface LoveDuration {
  totalDays: number;
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export interface NextMilestone {
  targetDays: number;
  daysRemaining: number;
  label: string;
}

export interface MilestoneDelta {
  days: number;
  status: "today" | "upcoming" | "past";
  label: string;
}

const STANDARD_MILESTONES = [
  100, 200, 300, 365, 500, 730, 1000, 1500, 2000, 3650,
];

function parseIsoDateLocal(isoDate: string): {
  year: number;
  month: number;
  day: number;
} | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function calculateLoveDuration(startDate: Date, now: Date): LoveDuration {
  if (now.getTime() <= startDate.getTime()) {
    return {
      totalDays: 0,
      years: 0,
      months: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const totalDays = Math.max(0, differenceInCalendarDays(now, startDate));
  const duration = intervalToDuration({ start: startDate, end: now });

  return {
    totalDays,
    years: duration.years ?? 0,
    months: duration.months ?? 0,
    days: duration.days ?? 0,
    hours: duration.hours ?? 0,
    minutes: duration.minutes ?? 0,
    seconds: duration.seconds ?? 0,
  };
}

export function getNextMilestone(totalDays: number): NextMilestone {
  const next = STANDARD_MILESTONES.find((m) => m > totalDays);
  const targetDays = next ?? Math.ceil((totalDays + 1) / 500) * 500;
  const daysRemaining = targetDays - totalDays;
  const label =
    targetDays === 365
      ? "1 năm yêu nhau"
      : targetDays === 730
        ? "2 năm yêu nhau"
        : `${targetDays} ngày`;

  return { targetDays, daysRemaining, label };
}

export function getZodiacSign(month: number, day: number): string {
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19))
    return "Bạch Dương";
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20))
    return "Kim Ngưu";
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return "Song Tử";
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return "Cự Giải";
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return "Sư Tử";
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return "Xử Nữ";
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22))
    return "Thiên Bình";
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21))
    return "Bọ Cạp";
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21))
    return "Nhân Mã";
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19))
    return "Ma Kết";
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18))
    return "Bảo Bình";
  return "Song Ngư";
}

export function getZodiacFromIso(birthdayIso?: string | null): string | null {
  if (!birthdayIso) return null;
  const parts = parseIsoDateLocal(birthdayIso);
  if (!parts) return null;
  return getZodiacSign(parts.month, parts.day);
}

export function calculateAge(
  birthdayIso: string | null | undefined,
  now: Date,
): number | null {
  if (!birthdayIso) return null;
  const parts = parseIsoDateLocal(birthdayIso);
  if (!parts) return null;

  let age = now.getFullYear() - parts.year;
  const currentMonth = now.getMonth() + 1;
  const currentDay = now.getDate();
  if (
    currentMonth < parts.month ||
    (currentMonth === parts.month && currentDay < parts.day)
  ) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export function formatIsoDateVi(isoDate: string): string {
  const parts = parseIsoDateLocal(isoDate);
  if (!parts) return isoDate;
  const dd = String(parts.day).padStart(2, "0");
  const mm = String(parts.month).padStart(2, "0");
  return `${dd}/${mm}/${parts.year}`;
}

export function getMilestoneDelta(
  eventDateIso: string,
  isRecurring: boolean,
  now: Date,
): MilestoneDelta {
  const parts = parseIsoDateLocal(eventDateIso);
  if (!parts) {
    return { days: 0, status: "today", label: "Hôm nay" };
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let target = new Date(parts.year, parts.month - 1, parts.day);

  if (isRecurring) {
    target = new Date(now.getFullYear(), parts.month - 1, parts.day);
    if (target.getTime() < today.getTime()) {
      target = new Date(now.getFullYear() + 1, parts.month - 1, parts.day);
    }
  }

  const diff = differenceInCalendarDays(target, today);
  if (diff === 0) {
    return { days: 0, status: "today", label: "Hôm nay" };
  }
  if (diff > 0) {
    return { days: diff, status: "upcoming", label: `Còn ${diff} ngày` };
  }
  const pastDays = Math.abs(diff);
  return { days: pastDays, status: "past", label: `Đã qua ${pastDays} ngày` };
}
