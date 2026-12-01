import { describe, expect, it } from "vitest";
import { visibleSignInEmail } from "@/lib/you-email";

describe("visibleSignInEmail", () => {
  it("shows the owner's normalized sign-in email", () => {
    expect(visibleSignInEmail("  Tape@Example.COM ")).toBe("tape@example.com");
    expect(visibleSignInEmail("floor.mouse+desk@anonymouse.app")).toBe("floor.mouse+desk@anonymouse.app");
  });

  it("fails closed instead of showing or inventing an address", () => {
    expect(visibleSignInEmail(null)).toBeNull();
    expect(visibleSignInEmail(undefined)).toBeNull();
    expect(visibleSignInEmail("")).toBeNull();
    expect(visibleSignInEmail("   ")).toBeNull();
    expect(visibleSignInEmail("not-an-email")).toBeNull();
    expect(visibleSignInEmail("+1 212 555 0148")).toBeNull();
    expect(visibleSignInEmail("Tape <tape@example.com>")).toBeNull();
  });
});
