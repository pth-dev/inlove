-- Inlove — Migration 0004: Mở rộng reaction_key cho toàn bộ Apple Emoji unified codepoint
-- Chạy file này trong Supabase SQL Editor.

alter table public.reactions
  drop constraint if exists reactions_reaction_key_check;

alter table public.reactions
  add constraint reactions_reaction_key_check
    check (char_length(trim(reaction_key)) between 1 and 32);
