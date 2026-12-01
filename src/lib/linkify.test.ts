import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LinkedText } from "@/components/linked-text";
import { linkify, linkifyMessage, type MessagePart } from "@/lib/linkify";
import { redactContacts } from "@/moderation/pii";

function visible(parts: MessagePart[]): string {
  return parts.map((part) => part.text).join("");
}

function links(parts: MessagePart[]): Array<{ text: string; href: string }> {
  return parts.flatMap((part) => (part.kind === "link" ? [{ text: part.text, href: part.href }] : []));
}

describe("linkify", () => {
  it("leaves ordinary text alone", () => {
    expect(linkify("The dollar is the tell.")).toEqual([{ kind: "text", text: "The dollar is the tell." }]);
    expect(linkify("")).toEqual([]);
  });

  it("links http(s) urls and prefixes bare www links with https", () => {
    const parts = linkify("see https://example.com/a and http://news.example/b and www.reuters.com/markets");
    expect(links(parts)).toEqual([
      { text: "https://example.com/a", href: "https://example.com/a" },
      { text: "http://news.example/b", href: "http://news.example/b" },
      { text: "www.reuters.com/markets", href: "https://www.reuters.com/markets" },
    ]);
    expect(visible(parts)).toBe("see https://example.com/a and http://news.example/b and www.reuters.com/markets");
  });

  it("does not swallow trailing punctuation or a balanced closing paren", () => {
    const samples = [
      ["Look https://example.com/path.", "https://example.com/path", "."],
      ["Look https://example.com/path,", "https://example.com/path", ","],
      ["(see https://example.com/path)", "https://example.com/path", ")"],
      ["https://example.com/path).", "https://example.com/path", ")."],
      ["wiki https://example.com/wiki/Foo_(bar).", "https://example.com/wiki/Foo_(bar)", "."],
      ["go www.example.com/a/b, now", "www.example.com/a/b", ", now"],
    ] as const;
    for (const [raw, display, trailing] of samples) {
      const parts = linkify(raw);
      const found = links(parts);
      expect(found, raw).toHaveLength(1);
      expect(found[0]?.text, raw).toBe(display);
      expect(found[0]?.href, raw).toBe(display.startsWith("www.") ? `https://${display}` : display);
      expect(visible(parts).endsWith(trailing), raw).toBe(true);
    }
  });

  it("keeps a comma that is part of the url", () => {
    const parts = linkify("https://example.com/search?q=a,b");
    expect(links(parts)).toEqual([
      { text: "https://example.com/search?q=a,b", href: "https://example.com/search?q=a,b" },
    ]);
  });

  it("rejects javascript, data, and other non-http schemes", () => {
    const raw = "javascript:alert(1) data:text/html,Hi mailto:jane@gmail.com tel:+12125550148 ftp://files.example/a vbscript:msg";
    const parts = linkify(raw);
    expect(parts.every((part) => part.kind === "text")).toBe(true);
    expect(visible(parts)).toBe(raw);
    for (const href of links(linkify(`javascript://example.com data:text/html,https://example.com/ok`))) {
      expect(href.href.startsWith("https://") || href.href.startsWith("http://")).toBe(true);
      expect(href.href).not.toMatch(/^(javascript|data|vbscript|mailto|tel|ftp):/i);
    }
  });

  it("does not link a token glued onto a word", () => {
    expect(linkify("nothttps://example.com/a")[0]).toEqual({ kind: "text", text: "nothttps://example.com/a" });
  });
});

describe("masking before linkify", () => {
  it("uses the same in-place mask as contact redaction", () => {
    expect(redactContacts("212-555-0199").text).toBe("****");
  });

  it("masks before linking so a url cannot keep a contact detail", () => {
    const raw = "https://drop.example/jane.doe@gmail.com/file";
    expect(JSON.stringify(linkify(raw))).toContain("jane.doe@gmail.com");
    const safe = linkifyMessage(raw);
    expect(JSON.stringify(safe)).not.toContain("jane.doe");
    expect(JSON.stringify(safe)).not.toContain("gmail.com");
    expect(safe.every((part) => part.kind === "text")).toBe(true);
    expect(visible(safe)).toBe(redactContacts(raw).text);
    expect(visible(safe)).toContain("****");
  });

  it("does not build a half-link when masking cuts through a url", () => {
    const cases = [
      "open https://example.com/212-555-0199/desk",
      "https://t.me/nightowl",
      "see https://example.com/user/jane.doe@gmail.com/profile",
      "https://user:secret@example.com/now",
    ];
    for (const raw of cases) {
      const parts = linkifyMessage(raw);
      expect(parts.every((part) => part.kind === "text"), raw).toBe(true);
      expect(visible(parts), raw).toBe(redactContacts(raw).text);
      expect(visible(parts), raw).toContain("****");
      expect(visible(parts), raw).not.toMatch(/212-555-0199|nightowl|jane\.doe@gmail|secret@example/);
    }
  });

  it("still links a clean url beside a masked detail", () => {
    const raw = "Call 212-555-0199 or https://www.reuters.com/markets, today. Also www.ft.com/content/banks.";
    const parts = linkifyMessage(raw);
    expect(visible(parts)).toBe(redactContacts(raw).text);
    expect(visible(parts)).toContain("****");
    expect(visible(parts)).not.toContain("212-555-0199");
    expect(links(parts)).toEqual([
      { text: "https://www.reuters.com/markets", href: "https://www.reuters.com/markets" },
      { text: "www.ft.com/content/banks", href: "https://www.ft.com/content/banks" },
    ]);
  });

  it("is stable when the masked text is linked again", () => {
    const raw = "Ping 212-555-0199 then https://example.com/a. and www.example.com/b)";
    const once = linkifyMessage(raw);
    expect(linkifyMessage(visible(once))).toEqual(once);
    expect(linkify(redactContacts(raw).text)).toEqual(once);
  });
});

describe("LinkedText", () => {
  it("renders anchors instead of html strings", () => {
    const html = renderToStaticMarkup(
      createElement(LinkedText, { text: "Read https://example.com/a. and www.news.example/b" }),
    );
    expect(html).toContain('href="https://example.com/a"');
    expect(html).toContain('href="https://www.news.example/b"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer nofollow"');
    expect(html).toContain("break-all");
    expect(html).toContain("text-primary");
    expect(html).toContain("hover:underline");
    expect(html).not.toContain("example.com/a.");
    expect(html).not.toContain("dangerouslySetInnerHTML");
    expect(html).not.toMatch(/href="(?!https?:\/\/)[^"]*"/);
  });

  it("does not put a masked contact into an anchor", () => {
    const html = renderToStaticMarkup(
      createElement(LinkedText, { text: "mail jane.doe@gmail.com via https://drop.example/jane.doe@gmail.com/x" }),
    );
    expect(html).not.toContain("jane.doe");
    expect(html).not.toContain("<a");
    expect(html).toContain("****");
  });
});
