import { describe, expect, it } from "vitest";
import {
  DEFAULT_QUICK_REACTIONS,
  mergeRecentReactions,
  normalizeReactionKey,
  resolveReactionAsset,
  unifiedToEmojiChar,
} from "./reactions";

describe("reactions helpers", () => {
  it("maps legacy reaction keys to Apple unified codepoints", () => {
    expect(normalizeReactionKey("heart")).toBe("2764-fe0f");
    expect(normalizeReactionKey("sparkles")).toBe("1f60d");
    expect(normalizeReactionKey("laugh")).toBe("1f602");
    expect(normalizeReactionKey("flame")).toBe("1f525");
    expect(normalizeReactionKey("star")).toBe("1f97a");
  });

  it("uses local PNG assets for default 5 emojis and CDN Apple PNG for extended emojis", () => {
    expect(resolveReactionAsset("heart").imageSrc).toBe("/reactions/heart.png");
    expect(resolveReactionAsset("1f60d").imageSrc).toBe(
      "/reactions/heart-eyes.png",
    );
    expect(resolveReactionAsset("1f389").imageSrc).toBe(
      "https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.1.2/img/apple/64/1f389.png",
    );
  });

  it("converts unified hex codepoints to fallback Unicode string", () => {
    expect(unifiedToEmojiChar("1f525").length).toBeGreaterThan(0);
    expect(unifiedToEmojiChar("invalid")).toBe("");
  });

  it("moves newly selected reaction to the front and caps quick bar at 5 items", () => {
    const updated = mergeRecentReactions(DEFAULT_QUICK_REACTIONS, "1f389", 5);
    expect(updated).toHaveLength(5);
    expect(updated[0]).toBe("1f389");
    expect(updated.includes("1f97a")).toBe(false);
  });
});
