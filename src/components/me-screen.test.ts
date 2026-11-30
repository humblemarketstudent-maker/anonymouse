import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MeScreen } from "@/components/me-screen";

const harness = vi.hoisted(() => ({
  contact: "tape@example.com" as string | null,
}));

vi.mock("@/backend", () => {
  const me = {
    id: "hum_me",
    alias: "TapeMouse",
    bioQuote: "Flat into the print",
    hashtags: ["markets", "nyc"],
    joinedAt: 1,
  };
  const floor = {
    me,
    session: { userId: "hum_me", method: "email", operator: false },
    users: [me, { id: "hum_other", alias: "OtherMouse", bioQuote: "Quiet peer", hashtags: ["books"], joinedAt: 2 }],
    blockedUsers: [],
    topHashtags: [{ tag: "markets", count: 2 }],
  };
  return {
    backend: {
      subscribe: () => () => undefined,
      getSnapshot: () => floor,
      ownContact: () => harness.contact,
      updateProfile: () => ({ ok: true }),
      setAvatar: () => ({ ok: true }),
      unblockUser: () => undefined,
      signOut: () => undefined,
      resetFloor: () => undefined,
    },
  };
});

function renderYou(): string {
  return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(MeScreen)));
}

function inputTag(html: string, id: string): string | undefined {
  const tags = html.match(/<input\b[^>]*>/g) ?? [];
  return tags.find((tag) => tag.includes(`id="${id}"`));
}

/** A real attribute, not a Tailwind `disabled:` or `read-only:` class. */
function hasAttribute(tag: string, name: string): boolean {
  return new RegExp(`(?:^|\\s)${name}(?:=|\\s|/?>)`, "i").test(tag);
}

describe("You page sign-in email", () => {
  beforeEach(() => {
    harness.contact = "tape@example.com";
  });

  it("shows the owner's email in a field that cannot be edited", () => {
    const html = renderYou();
    const email = inputTag(html, "sign-in-email");
    expect(email).toBeTruthy();
    expect(email).toContain('value="tape@example.com"');
    expect(hasAttribute(email ?? "", "disabled")).toBe(true);
    expect(hasAttribute(email ?? "", "readonly")).toBe(true);
    expect(email).toContain('aria-readonly="true"');
    expect(email).toContain('aria-disabled="true"');
    expect(email).not.toMatch(/\bname=/);
    expect(html.split("tape@example.com").length - 1).toBe(1);
    expect(html).not.toMatch(/change email/i);
    expect(html).not.toMatch(/re-verify/i);

    const alias = inputTag(html, "edit-alias");
    expect(alias).toBeTruthy();
    expect(alias).toContain('value="TapeMouse"');
    expect(hasAttribute(alias ?? "", "disabled")).toBe(false);
    expect(hasAttribute(alias ?? "", "readonly")).toBe(false);
    expect(html).toContain("Flat into the print");
    expect(html).toContain("markets");
    const save = html.match(/<button\b[^>]*>\s*Save profile\s*<\/button>/);
    expect(save).toBeTruthy();
    expect(hasAttribute(save?.[0] ?? "", "disabled")).toBe(true);
  });

  it("does not render an empty email field when the session has no address", () => {
    for (const contact of [null, "", "   ", "not-an-email", "+12125550148"]) {
      harness.contact = contact;
      const html = renderYou();
      expect(inputTag(html, "sign-in-email"), String(contact)).toBeUndefined();
      expect(html).not.toContain("tape@example.com");
      expect(html).not.toContain("@");
      expect(inputTag(html, "edit-alias")).toContain('value="TapeMouse"');
      expect(html).toContain("Flat into the print");
    }
  });
});
