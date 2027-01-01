import assert from "node:assert/strict";
import { describe, it } from "node:test";

describe("lib/work", () => {
  it("shouldShowStars hides counts under 50", async () => {
    const { shouldShowStars } = await import("@/lib/work");
    assert.equal(shouldShowStars(0), false);
    assert.equal(shouldShowStars(1), false);
    assert.equal(shouldShowStars(49), false);
  });

  it("shouldShowStars shows counts of 50 or more", async () => {
    const { shouldShowStars } = await import("@/lib/work");
    assert.equal(shouldShowStars(50), true);
    assert.equal(shouldShowStars(671), true);
  });

  it("shouldShowStars hides a missing count", async () => {
    const { shouldShowStars } = await import("@/lib/work");
    assert.equal(shouldShowStars(null), false);
  });

  it("getProjectCardHref links a project id to its project page", async () => {
    const { getProjectCardHref } = await import("@/lib/work");
    assert.equal(getProjectCardHref("trazo"), "/project/trazo");
    assert.equal(getProjectCardHref("winkfold"), "/project/winkfold");
  });
});
