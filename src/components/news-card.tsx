import { toast } from "sonner";
import type { NewsLink } from "@/backend/types";
import { contactViolation } from "@/lib/contact";
import { hostnameOf } from "@/lib/news";
import { sanitizeNewsUrl } from "@/lib/news-url";
import { cn } from "@/lib/utils";

export function NewsCard({
  news,
  className,
  preview = false,
  trusted = false,
}: {
  news: NewsLink;
  className?: string;
  /** Composer preview keeps the toast. A posted card opens the article. */
  preview?: boolean;
  /** Official-bot headline. The feed URL is not run through user phone masking. */
  trusted?: boolean;
}) {
  const href = sanitizeNewsUrl(news.url);
  const blocked = !trusted && (contactViolation(news.url) != null || contactViolation(href ?? "") != null);
  const openable = Boolean(href) && !blocked;
  const body = (
    <>
      <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-primary">{news.source}</div>
      <div className="mt-1 text-[15px] font-medium leading-snug">{news.title}</div>
      {news.summary ? <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{news.summary}</p> : null}
      <div className="mt-2 truncate text-[11px] text-muted-foreground/80">{hostnameOf(news.url)}</div>
    </>
  );
  const classNames = cn(
    "block rounded-md border border-border bg-card/80 p-2 text-left transition-colors hover:border-primary/40",
    className,
  );
  if (!openable || !href) return <div className={classNames}>{body}</div>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={classNames}
      onClick={
        preview
          ? (event) => {
              event.preventDefault();
              event.stopPropagation();
              toast("Preview only", {
                description: `${news.source} stays on the floor in this prototype.`,
              });
            }
          : undefined
      }
    >
      {body}
    </a>
  );
}
