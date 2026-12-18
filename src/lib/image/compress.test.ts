import { describe, expect, it } from "vitest";
import { getDigitalZoomScale, getTargetHardwareZoom } from "./compress";

describe("camera zoom helpers", () => {
  it("maps digital zoom levels to distinct framing scales", () => {
    expect(getDigitalZoomScale("0.5x", false)).toBe(1);
    expect(getDigitalZoomScale("1x", false)).toBe(1.25);
    expect(getDigitalZoomScale("2x", false)).toBe(2.2);
  });

  it("disables digital zoom scaling when hardware zoom is active", () => {
    expect(getDigitalZoomScale("0.5x", true)).toBe(1);
    expect(getDigitalZoomScale("1x", true)).toBe(1);
    expect(getDigitalZoomScale("2x", true)).toBe(1);
  });

  it("clamps hardware zoom to device capabilities", () => {
    expect(getTargetHardwareZoom("0.5x", 0.5, 4)).toBe(0.5);
    expect(getTargetHardwareZoom("0.5x", 1, 5)).toBe(1);
    expect(getTargetHardwareZoom("2x", 0.5, 1.8)).toBe(1.8);
  });
});
