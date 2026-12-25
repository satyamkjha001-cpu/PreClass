import "server-only";

import argon2 from "argon2";

/** Hashes a password with Argon2id. The salt is stored inside the hash. */
export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

let dummyHash: Promise<string> | undefined;

/**
 * Checks a password against a stored hash.
 *
 * Pass null when the account does not exist. A dummy hash is then checked so
 * the response takes about as long as for a real account, and an attacker
 * cannot use timing to discover which emails are registered.
 */
export async function verifyPassword(
  storedHash: string | null,
  password: string,
): Promise<boolean> {
  if (storedHash === null) {
    dummyHash ??= hashPassword("dummy-password-for-constant-timing");
    await argon2.verify(await dummyHash, password);
    return false;
  }

  return argon2.verify(storedHash, password);
}
