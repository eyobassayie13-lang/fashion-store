import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/safe-redirect";

describe("safeRedirectPath", () => {
  it.each(["/account", "/products/linen-shirt?colour=sky", "/women/shirts#top"])("keeps same-site path %s", (p) => {
    expect(safeRedirectPath(p)).toBe(p);
  });
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/\n/evil.com", "javascript:alert(1)", "", null, 42])(
    "rejects %s",
    (p) => {
      expect(safeRedirectPath(p)).toBe("/account");
    },
  );
});
