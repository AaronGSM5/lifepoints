import type { UserSummary } from "../../contracts/users.js";
import Progression from "../progression/index.js";
import type { UserRow } from "./users.js";

export const toUserSummary = (u: UserRow, isFollowing: boolean): UserSummary => ({
  id: u.id,
  name: u.name,
  username: u.displayUsername ?? u.username,
  image: u.image,
  level: Progression.levelFromTotal(u.totalEarnedLifepoints).level,
  isFollowing
});
