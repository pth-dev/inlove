export interface MilestoneItem {
  id: string;
  coupleId: string;
  title: string;
  description: string | null;
  eventDate: string;
  coverPath: string | null;
  signedCoverUrl: string | null;
  isRecurring: boolean;
  createdAt: string;
}
