// Öffentliche Schnittstelle des Moduls social (Posts, Likes, Feed; Kommentare folgen).
import {
  countPosts,
  createPost,
  deletePost,
  feed,
  finalizePostMedia,
  getPost,
  like,
  postsOfUser,
  toPostDtos,
  unlike
} from "./posts.js";

export type { CreatePostError, LikeState, PostRow } from "./posts.js";

export default {
  createPost,
  finalizePostMedia,
  getPost,
  feed,
  postsOfUser,
  countPosts,
  deletePost,
  like,
  unlike,
  toPostDtos
};
