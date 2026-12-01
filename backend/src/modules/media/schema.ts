import { sql } from "drizzle-orm";
import { check, index, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "../auth/schema.js";

export const mediaPurpose = pgEnum("media_purpose", ["avatar", "post"]);
// pending: Upload-URL ausgegeben · processing: Datei liegt vor, Worker läuft · ready: ausgeliefert · rejected: ungültig oder gesperrt
export const mediaStatus = pgEnum("media_status", ["pending", "processing", "ready", "rejected"]);

export const media = pgTable(
  "media",
  {
    id: uuid().primaryKey(),
    ownerId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: mediaPurpose().notNull(),
    status: mediaStatus().notNull().default("pending"),
    // Original-Upload (privat, wird nach der Verarbeitung gelöscht)
    uploadKey: text().notNull().unique(),
    contentType: text().notNull(),
    // Öffentliche, neu kodierte Varianten ohne EXIF-Daten
    displayKey: text(),
    thumbKey: text(),
    width: integer(),
    height: integer(),
    rejectReason: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date())
  },
  (t) => [
    index("media_owner_idx").on(t.ownerId),
    check(
      "media_ready_has_keys",
      sql`${t.status} <> 'ready' or (${t.displayKey} is not null and ${t.thumbKey} is not null)`
    )
  ]
);
