import { normalizeEmail } from "@/backend/email";

/**
 * Address the owner may see on You.
 * Empty, missing, or unusable contacts stay hidden. Nothing is invented.
 */
export function visibleSignInEmail(contact: string | null | undefined): string | null {
  if (typeof contact !== "string") return null;
  return normalizeEmail(contact);
}
