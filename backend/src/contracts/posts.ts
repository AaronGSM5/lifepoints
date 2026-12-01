import { z } from "zod";

import { IsoDateTime, PageQuery, Uuid } from "./common.js";
import { ImageDto } from "./media.js";
import { UserSummary } from "./users.js";

export const PostDto = z.object({
  id: Uuid,
  author: UserSummary,
  caption: z.string(),
  // processing: wird verarbeitet/geprüft (nur für den Autor sichtbar) · published · hidden: gesperrt
  status: z.enum(["processing", "published", "hidden"]),
  image: ImageDto.nullable(),
  likeCount: z.number().int(),
  likedByMe: z.boolean(),
  task: z.object({
    id: Uuid,
    runId: Uuid,
    title: z.string(),
    icon: z.string(),
    lifepoints: z.number().int(),
    completedAt: IsoDateTime.nullable()
  }),
  createdAt: IsoDateTime
});
export type PostDto = z.infer<typeof PostDto>;

export const CreatePostBody = z.object({
  mediaId: Uuid,
  // Ein eigener, in den letzten 24 Stunden erledigter Durchlauf
  taskRunId: Uuid,
  caption: z.string().trim().max(500).default("")
});

export const FeedQuery = PageQuery;
export const LikeResponse = z.object({ likeCount: z.number().int(), likedByMe: z.boolean() });
