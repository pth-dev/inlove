export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ReactionKey = string;

export interface Database {
  public: {
    Tables: {
      couples: {
        Row: {
          id: string;
          invite_token: string | null;
          love_start_date: string;
          theme: string;
          widget_token: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          invite_token?: string | null;
          love_start_date?: string;
          theme?: string;
          widget_token?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          invite_token?: string | null;
          love_start_date?: string;
          theme?: string;
          widget_token?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          couple_id: string | null;
          display_name: string;
          nickname: string | null;
          avatar_url: string | null;
          birthday: string | null;
          push_subscription: Json | null;
          updated_at: string;
        };
        Insert: {
          id: string;
          couple_id?: string | null;
          display_name?: string;
          nickname?: string | null;
          avatar_url?: string | null;
          birthday?: string | null;
          push_subscription?: Json | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          couple_id?: string | null;
          display_name?: string;
          nickname?: string | null;
          avatar_url?: string | null;
          birthday?: string | null;
          push_subscription?: Json | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      photos: {
        Row: {
          id: string;
          couple_id: string;
          sender_id: string;
          image_path: string;
          media_type: "image" | "live_video";
          video_path: string | null;
          caption: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          sender_id: string;
          image_path: string;
          media_type?: "image" | "live_video";
          video_path?: string | null;
          caption?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          couple_id?: string;
          sender_id?: string;
          image_path?: string;
          media_type?: "image" | "live_video";
          video_path?: string | null;
          caption?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      reactions: {
        Row: {
          id: string;
          photo_id: string;
          user_id: string;
          reaction_key: ReactionKey;
          created_at: string;
        };
        Insert: {
          id?: string;
          photo_id: string;
          user_id: string;
          reaction_key: ReactionKey;
          created_at?: string;
        };
        Update: {
          id?: string;
          photo_id?: string;
          user_id?: string;
          reaction_key?: ReactionKey;
          created_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          couple_id: string;
          photo_id: string | null;
          user_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          photo_id?: string | null;
          user_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          couple_id?: string;
          photo_id?: string | null;
          user_id?: string;
          content: string;
          created_at?: string;
        };
        Relationships: [];
      };
      milestones: {
        Row: {
          id: string;
          couple_id: string;
          title: string;
          description: string | null;
          event_date: string;
          cover_path: string | null;
          is_recurring: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          title: string;
          description?: string | null;
          event_date: string;
          cover_path?: string | null;
          is_recurring?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          couple_id?: string;
          title?: string;
          description?: string | null;
          event_date?: string;
          cover_path?: string | null;
          is_recurring?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      bucket_items: {
        Row: {
          id: string;
          couple_id: string;
          created_by: string;
          title: string;
          is_completed: boolean;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          created_by: string;
          title: string;
          is_completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          couple_id?: string;
          created_by?: string;
          title?: string;
          is_completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      my_couple_id: {
        Args: Record<string, never>;
        Returns: string | null;
      };
      create_couple_invite: {
        Args: Record<string, never>;
        Returns: {
          couple_id: string;
          invite_token: string | null;
          member_count: number;
        }[];
      };
      regenerate_invite_token: {
        Args: Record<string, never>;
        Returns: string;
      };
      get_invite_preview: {
        Args: { p_token: string };
        Returns: {
          inviter_name: string | null;
          inviter_avatar: string | null;
          is_valid: boolean;
        }[];
      };
      accept_invite: {
        Args: { p_token: string };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
