import { customAlphabet } from "nanoid";

// URL-safe lowercase alphanumeric alphabet (10 chars => ~59 bits of entropy)
const generateSlugInternal = customAlphabet(
  "0123456789abcdefghijklmnopqrstuvwxyz",
  10
);

export function generateEventSlug(): string {
  return generateSlugInternal();
}
