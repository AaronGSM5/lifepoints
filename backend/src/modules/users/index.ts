// Öffentliche Schnittstelle des Moduls users (Profil, Folgen, Suche).
import { toUserSummary } from "./dto.js";
import {
  applyAvatar,
  follow,
  followCounts,
  followedAmong,
  followingIds,
  getUser,
  getUserByUsername,
  getUsersByIds,
  listFollowers,
  listFollowing,
  searchUsers,
  setAvatarMedia,
  suggestUsers,
  unfollow,
  updateProfile
} from "./users.js";

export type { ProfilePatch, UpdateError, UserRow } from "./users.js";

export default {
  getUser,
  getUsersByIds,
  getUserByUsername,
  updateProfile,
  setAvatarMedia,
  applyAvatar,
  follow,
  unfollow,
  followCounts,
  followedAmong,
  followingIds,
  listFollowing,
  listFollowers,
  searchUsers,
  suggestUsers,
  toUserSummary
};
