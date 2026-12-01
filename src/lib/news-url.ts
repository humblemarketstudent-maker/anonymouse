/**
 * http(s) links only. Tracking params can be removed. The host and path stay.
 * A link with embedded credentials, or a contact-channel host, is not a headline.
 */

const TRACKING = new Set([
  "fbclid",
  "gclid",
  "gclsrc",
  "dclid",
  "mc_cid",
  "mc_eid",
  "igshid",
  "igsh",
  "mkt_tok",
  "vero_id",
  "wickedid",
  "yclid",
  "_hsenc",
  "_hsmi",
  "twclid",
  "ttclid",
  "msclkid",
  "ncid",
  "ref_src",
  "ref_url",
  "at_medium",
  "at_campaign",
  "at_custom1",
  "at_custom2",
  "at_custom3",
  "at_custom4",
  "emc",
  "cmpid",
]);

const CONTACT_HOSTS = ["t.me", "telegram.me", "telegram.dog"];

function isTrackingKey(key: string): boolean {
  const name = key.toLowerCase();
  if (name.startsWith("utm_") || name.startsWith("hsa_")) return true;
  return TRACKING.has(name);
}

function contactHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  return CONTACT_HOSTS.some((item) => host === item || host.endsWith(`.${item}`));
}

function stripTracking(search: string): string {
  if (!search || search === "?") return "";
  const kept = search
    .slice(1)
    .split("&")
    .filter((part) => {
      if (!part) return false;
      const raw = part.split("=")[0] ?? "";
      let key = raw;
      try {
        key = decodeURIComponent(raw.replace(/\+/g, " "));
      } catch {
        key = raw;
      }
      return !isTrackingKey(key);
    });
  return kept.length > 0 ? `?${kept.join("&")}` : "";
}

/** Public http(s) URL, or null when it should not be posted or opened. */
export function sanitizeNewsUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2000) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (!url.hostname || !url.hostname.includes(".")) return null;
  if (contactHost(url.hostname)) return null;
  const search = stripTracking(url.search);
  const next = `${url.origin}${url.pathname}${search}`;
  if (next.length > 2000) return null;
  return next;
}
