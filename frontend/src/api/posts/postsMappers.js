// Backend-PostDto (GET /feed, POST /posts) → Form eines Feed-Eintrags (FeedItem)
export const mapPost = (post) => ({
  id: post.id,
  type: "image",
  username: post.author.username || post.author.name,
  avatar: post.author.image || undefined,
  description: post.caption,
  // Das Bild gibt es erst, wenn der worker es verarbeitet hat (status "processing" → "published")
  image: post.image?.url ?? null,
  status: post.status,
  initialLikes: post.likeCount,
  taskId: post.task.id,
  taskName: post.task.title,
  taskPoints: post.task.lifepoints,
  createdAt: post.createdAt
});

// Formular „Post erstellen“ → POST /posts
export const toCreatePostBody = ({ mediaId, taskRunId, caption }) => ({
  mediaId,
  taskRunId,
  caption: caption?.trim() ?? ""
});
