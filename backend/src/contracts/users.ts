import { z } from "zod";

import { IsoDateTime, Language, PageQuery, Uuid } from "./common.js";
import { Progress } from "./runs.js";

export const UserSummary = z.object({
  id: Uuid,
  name: z.string(),
  username: z.string().nullable(),
  image: z.string().nullable(),
  level: z.number().int(),
  isFollowing: z.boolean()
});
export type UserSummary = z.infer<typeof UserSummary>;

export const Counts = z.object({
  followers: z.number().int(),
  following: z.number().int(),
  posts: z.number().int(),
  completedTasks: z.number().int()
});

export const PublicProfile = UserSummary.extend({
  bio: z.string(),
  streak: z.number().int(),
  counts: Counts,
  createdAt: IsoDateTime
});

// Status des aktuellen Avatar-Uploads: processing = der worker verarbeitet das Bild noch, rejected = abgelehnt
// (Moderation oder ungültiges Bild); null = kein offener Upload bzw. fertig verarbeitet
export const AvatarStatus = z.enum(["processing", "rejected"]);

export const MeDto = z.object({
  id: Uuid,
  email: z.string().email(),
  emailVerified: z.boolean(),
  name: z.string(),
  username: z.string().nullable(),
  image: z.string().nullable(),
  avatarStatus: AvatarStatus.nullable(),
  bio: z.string(),
  timezone: z.string(),
  language: Language,
  createdAt: IsoDateTime,
  // null = neues Konto: die App zeigt nach dem ersten Login das Onboarding (POST /me/onboarding setzt den Zeitpunkt)
  onboardingCompletedAt: IsoDateTime.nullable(),
  progress: Progress,
  counts: Counts
});
export type MeDto = z.infer<typeof MeDto>;

export const UpdateMeBody = z
  .object({
    name: z.string().trim().min(1).max(60),
    username: z.string().trim().min(3).max(30),
    bio: z.string().max(300),
    timezone: z.string().min(1).max(64),
    language: Language,
    // Zuvor über POST /media/uploads (purpose: avatar) hochgeladenes Bild; null entfernt den Avatar
    avatarMediaId: Uuid.nullable()
  })
  .partial();

export const SearchQuery = z.object({
  q: z.string().trim().min(1).max(50),
  limit: z.coerce.number().int().min(1).max(50).default(20)
});

export const LimitQuery = z.object({ limit: z.coerce.number().int().min(1).max(50).default(10) });
export const UsernameParams = z.object({ username: z.string().min(1).max(30) });
export const FollowListQuery = PageQuery;
export const UserList = z.object({ data: z.array(UserSummary) });
