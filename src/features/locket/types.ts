import type { ReactionKey } from "@/features/locket/lib/reactions";

export type PhotoMediaType = "image" | "live_video";

export interface LocketMember {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface LocketPhotoItem {
  id: string;
  coupleId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string | null;
  imagePath: string;
  signedUrl: string;
  mediaType: PhotoMediaType;
  videoPath: string | null;
  signedVideoUrl: string | null;
  caption: string | null;
  createdAt: string;
  hasReaction: boolean;
  recentReactions: string[];
}

export interface PhotoReactionItem {
  id: string;
  photoId: string;
  userId: string;
  reactionKey: ReactionKey;
  createdAt: string;
}

export interface PhotoMessageItem {
  id: string;
  coupleId: string;
  photoId: string | null;
  userId: string;
  senderName: string;
  content: string;
  createdAt: string;
}

export interface LocketPhotoDetail {
  photo: LocketPhotoItem;
  reactions: PhotoReactionItem[];
  messages: PhotoMessageItem[];
}
