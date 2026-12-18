import { createClient } from "@/lib/supabase/server";
import type { MilestoneItem } from "./types";

const SIGNED_URL_TTL_SECONDS = 60 * 60;

export async function getCoupleMilestones(
  coupleId: string,
): Promise<MilestoneItem[]> {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("milestones")
    .select("*")
    .eq("couple_id", coupleId)
    .order("event_date", { ascending: false })
    .limit(100);

  if (!rows || rows.length === 0) return [];

  const coverPaths = rows
    .map((r) => r.cover_path)
    .filter((p): p is string => Boolean(p));

  const urlMap = new Map<string, string>();
  if (coverPaths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from("photos")
      .createSignedUrls(coverPaths, SIGNED_URL_TTL_SECONDS);
    for (const item of signedList ?? []) {
      if (item.path && item.signedUrl) {
        urlMap.set(item.path, item.signedUrl);
      }
    }
  }

  return rows.map((row) => ({
    id: row.id,
    coupleId: row.couple_id,
    title: row.title,
    description: row.description,
    eventDate: row.event_date,
    coverPath: row.cover_path ?? null,
    signedCoverUrl: row.cover_path ? (urlMap.get(row.cover_path) ?? null) : null,
    isRecurring: row.is_recurring,
    createdAt: row.created_at,
  }));
}
