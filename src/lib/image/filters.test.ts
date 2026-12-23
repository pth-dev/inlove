import { describe, expect, it } from "vitest";
import {
  applyPixelFilter,
  CAMERA_FILTERS,
  getCameraFilter,
} from "./filters";

describe("camera filters", () => {
  it("exposes 5 editorial filters starting with original", () => {
    expect(CAMERA_FILTERS).toHaveLength(5);
    expect(getCameraFilter("original").cssFilter).toBe("none");
    expect(getCameraFilter("mono").label).toBe("Đen trắng");
  });

  it("leaves pixels untouched for original filter", () => {
    const pixels = new Uint8ClampedArray([120, 80, 40, 255]);
    applyPixelFilter(pixels, "original");
    expect(Array.from(pixels)).toEqual([120, 80, 40, 255]);
  });

  it("converts rgb channels equally for mono filter", () => {
    const pixels = new Uint8ClampedArray([200, 100, 50, 255]);
    applyPixelFilter(pixels, "mono");
    expect(pixels[0]).toBe(pixels[1]);
    expect(pixels[1]).toBe(pixels[2]);
    expect(pixels[3]).toBe(255);
  });

  it("warms red channel relative to blue for warm filter", () => {
    const pixels = new Uint8ClampedArray([120, 120, 120, 255]);
    applyPixelFilter(pixels, "warm");
    expect(pixels[0]).toBeGreaterThan(pixels[2]);
  });
});
