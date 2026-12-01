import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ModerationProvider } from "@/components/moderation";

vi.mock("@/hooks/use-floor", () => ({
  useFloor: () => ({
    friendIds: ["peer_1"],
    usersById: new Map([
      ["peer_1", { id: "peer_1", alias: "NightOwl", bioQuote: "Quiet", hashtags: [] as string[], joinedAt: 0 }],
    ]),
    threads: [
      {
        id: "thread_1",
        peerId: "peer_1",
        origin: "direct" as const,
        updatedAt: 0,
        unread: 0,
        preview: "",
        permanent: false,
      },
    ],
    messages: [] as [],
    me: { id: "me_1", alias: "Tape", bioQuote: "Here", hashtags: [] as string[], joinedAt: 0 },
    rooms: [] as [],
    chatters: [] as [],
    joinedRoomIds: [] as string[],
    session: null,
    topHashtags: [] as string[],
  }),
}));

import { Composer } from "@/components/composer";
import { ThreadScreen } from "@/components/thread-screen";

function markup(node: ReturnType<typeof createElement>): string {
  return renderToStaticMarkup(node);
}

describe("composer link button", () => {
  it("does not render a link button in a room", () => {
    const html = markup(createElement(Composer, { roomId: "room_1", placeholder: "Say something" }));
    expect(html).not.toContain("Share a link");
    expect(html).not.toContain("Close link");
    expect(html).not.toContain("Link to share");
    expect(html).toContain("Attach a file");
    expect(html).toContain("Send");
    expect(html).toContain("Blast to friends");
    expect(html).toContain("Say something");
  });

  it("does not render a link button in a MSG thread", () => {
    const html = markup(
      createElement(
        MemoryRouter,
        null,
        createElement(ModerationProvider, null, createElement(ThreadScreen, { threadId: "thread_1" })),
      ),
    );
    expect(html).not.toContain("Share a link");
    expect(html).not.toContain("Close link");
    expect(html).not.toContain("Link to share");
    expect(html).toContain("Attach a file");
    expect(html).toContain("Send");
    expect(html).toContain("Message NightOwl");
    expect(html).toContain("NightOwl");
  });
});
