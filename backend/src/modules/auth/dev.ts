import { eq } from "drizzle-orm";

import type { Db } from "../../db/client.js";
import { users } from "./schema.js";

export type VerifiedUser = { readonly id: string; readonly email: string; readonly username: string | null };

// NUR FÜR DIE ENTWICKLUNG: markiert die E-Mail-Adresse eines Kontos als bestätigt, ohne den Link aus der Mail.
// better-auth speichert E-Mail-Adressen klein geschrieben.
export const markEmailVerified = async (db: Db, email: string): Promise<VerifiedUser | null> => {
  const [row] = await db
    .update(users)
    .set({ emailVerified: true })
    .where(eq(users.email, email.trim().toLowerCase()))
    .returning({ id: users.id, email: users.email, username: users.username });
  return row ?? null;
};
