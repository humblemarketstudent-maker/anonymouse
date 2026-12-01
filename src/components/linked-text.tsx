import { linkifyMessage } from "@/lib/linkify";

/** Renders masked chat text. Links are anchors, never HTML strings. */
export function LinkedText({ text }: { text: string }) {
  const parts = linkifyMessage(text);
  if (parts.length === 0) return null;
  return parts.map((part, index) =>
    part.kind === "link" ? (
      <a
        key={index}
        href={part.href}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="break-all text-primary underline-offset-2 hover:underline"
      >
        {part.text}
      </a>
    ) : (
      <span key={index}>{part.text}</span>
    ),
  );
}
