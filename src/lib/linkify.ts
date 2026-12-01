import { redactContacts } from "@/moderation/pii";

export type MessagePart =
  | { kind: "text"; text: string }
  | { kind: "link"; text: string; href: string };

const CANDIDATE = /(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
const TRAILING = new Set([".", ",", ";", ":", "!", "?", "…"]);

/**
 * Mask contact details first, then split the masked text into plain runs and links.
 * Href values come only from that masked string, so a URL cannot carry a phone,
 * email, or handle that masking would have removed. A URL that masking cut into
 * stays plain text instead of becoming a half-link.
 */
export function linkifyMessage(text: string): MessagePart[] {
  return linkify(redactContacts(text).text);
}

/** Split text that is already safe to show. Does not mask. */
export function linkify(text: string): MessagePart[] {
  if (!text) return [];
  const parts: MessagePart[] = [];
  let cursor = 0;
  for (const match of text.matchAll(CANDIDATE)) {
    const start = match.index ?? 0;
    const raw = match[0] ?? "";
    if (!raw) continue;
    if (start > 0 && /[A-Za-z0-9@]/.test(text.charAt(start - 1))) continue;
    const display = trimTrailing(raw);
    const href = safeHref(display);
    if (!href) continue;
    if (start > cursor) parts.push({ kind: "text", text: text.slice(cursor, start) });
    parts.push({ kind: "link", text: display, href });
    cursor = start + display.length;
  }
  if (cursor < text.length) parts.push({ kind: "text", text: text.slice(cursor) });
  return parts;
}

function trimTrailing(raw: string): string {
  let end = raw.length;
  while (end > 0) {
    const ch = raw.charAt(end - 1);
    if (ch === ")" || ch === "]" || ch === "}") {
      const open = ch === ")" ? "(" : ch === "]" ? "[" : "{";
      let opens = 0;
      let closes = 0;
      for (let index = 0; index < end; index += 1) {
        const current = raw.charAt(index);
        if (current === open) opens += 1;
        else if (current === ch) closes += 1;
      }
      if (closes <= opens) break;
      end -= 1;
      continue;
    }
    if (TRAILING.has(ch)) {
      end -= 1;
      continue;
    }
    break;
  }
  return raw.slice(0, end);
}

/** http(s) only. Bare www links get an https scheme. A mask inside the token is not a link. */
function safeHref(display: string): string | null {
  if (!display || display.includes("****")) return null;
  const candidate = /^www\./i.test(display) ? `https://${display}` : display;
  if (!/^https?:\/\//i.test(candidate)) return null;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const hostname = url.hostname;
  if (!hostname || hostname === "." || hostname.endsWith(".")) return null;
  const href = url.href;
  if (!/^https?:\/\//i.test(href) || href.includes("****")) return null;
  return href;
}
