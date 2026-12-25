import "server-only";

import { randomInt } from "node:crypto";

// Must match joinCodeSchema. No 0, 1, I, L, O or U: they are easily misread.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const LENGTH = 8;

/** About 650 billion possibilities, so guessing a code is impractical. */
export function generateJoinCode(): string {
  return Array.from(
    { length: LENGTH },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join("");
}
