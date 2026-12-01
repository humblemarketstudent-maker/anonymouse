import { describe, expect, it } from "vitest";
import { ATTACHMENT_TOO_BIG, validateAttachment } from "@/lib/files";
import { buildOutgoing } from "@/lib/outgoing";
import type { ChatAttachment } from "@/backend/types";

const limits = { maxLength: 600, lengthError: "Keep the message under 600 characters." };

function textFile(contents: string, name = "note.txt"): ChatAttachment {
  const bytes = new TextEncoder().encode(contents);
  const dataUrl = `data:text/plain;base64,${btoa(String.fromCharCode(...bytes))}`;
  return { name, mime: "text/plain", size: bytes.length, dataUrl };
}

describe("buildOutgoing", () => {
  it("sends a caption or a file, and keeps a typed url in the body", () => {
    const file = textFile("hello");
    const onlyFile = buildOutgoing({ body: "", attachment: file, ...limits });
    expect(onlyFile).toEqual({ body: "", attachment: file });
    const typed = buildOutgoing({
      body: "Worth a look https://www.reuters.com/markets/us/dollar-holds",
      ...limits,
    });
    expect(typed).toEqual({
      body: "Worth a look https://www.reuters.com/markets/us/dollar-holds",
      attachment: undefined,
    });
    const onlyUrl = buildOutgoing({ body: "https://www.reuters.com/markets/us/dollar-holds", ...limits });
    expect(onlyUrl).toEqual({
      body: "https://www.reuters.com/markets/us/dollar-holds",
      attachment: undefined,
    });
  });

  it("does not turn a contact link into a card", () => {
    const held = [
      "text me 212-555-0199",
      "mailto:jane@gmail.com",
      "tel:+12125550148",
      "come through https://t.me/nightowl",
      "https://telegram.me/nightowl",
    ];
    for (const body of held) {
      expect(buildOutgoing({ body, ...limits }), body).toEqual({ body, attachment: undefined });
    }
  });

  it("rejects an oversized attachment", () => {
    const file = textFile("hello");
    file.size = 500_000;
    expect(validateAttachment(file)).toBe(ATTACHMENT_TOO_BIG);
  });
});
