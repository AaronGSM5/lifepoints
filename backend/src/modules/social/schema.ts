import { sql } from "drizzle-orm";
import { check, index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "../auth/schema.js";
import { media } from "../media/schema.js";
import { taskRuns } from "../runs/schema.js";

// processing: Bild wird verarbeitet/geprüft · published: im Feed sichtbar · hidden: von der Prüfung gesperrt
export const postStatus = pgEnum("post_status", ["processing", "published", "hidden"]);

export const posts = pgTable(
  "posts",
  {
    id: uuid().primaryKey(),
    authorId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Jeder Post zeigt einen erledigten Task; pro Durchlauf höchstens ein Post
    taskRunId: uuid()
      .notNull()
      .unique()
      .references(() => taskRuns.id, { onDelete: "cascade" }),
    mediaId: uuid()
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    caption: text().notNull().default(""),
    status: postStatus().notNull().default("processing"),
    likeCount: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date())
  },
  (t) => [
    check("posts_caption_length", sql`char_length(${t.caption}) <= 500`),
    check("posts_like_count_non_negative", sql`${t.likeCount} >= 0`),
    index("posts_author_idx").on(t.authorId, t.id),
    index("posts_published_idx")
      .on(t.id)
      .where(sql`${t.status} = 'published'`)
  ]
);

export const postLikes = pgTable(
  "post_likes",
  {
    postId: uuid()
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow()
  },
  (t) => [primaryKey({ columns: [t.postId, t.userId] }), index("post_likes_user_idx").on(t.userId)]
);
