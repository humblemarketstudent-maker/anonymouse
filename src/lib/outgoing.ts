import type { ChatAttachment, NewsLink } from "@/backend/types";

export interface OutgoingDraft {
  body: string;
  news?: NewsLink;
  attachment?: ChatAttachment;
}

/**
 * Composer payload for a room line or a private message.
 * A typed URL stays in the body. The transcript links it after contact masking.
 */
export function buildOutgoing(input: {
  body: string;
  attachment?: ChatAttachment;
  maxLength: number;
  lengthError: string;
}): OutgoingDraft | { error: string } {
  const body = input.body.trim();
  if (body.length > input.maxLength) return { error: input.lengthError };
  if (!body && !input.attachment) return { error: "Write a message or attach a file." };
  return { body, attachment: input.attachment };
}
