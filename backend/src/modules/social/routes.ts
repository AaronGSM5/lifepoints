import { z } from "zod";

import { ErrorBody, IdParams, paged, PageQuery } from "../../contracts/common.js";
import { CreatePostBody, FeedQuery, LikeResponse, PostDto } from "../../contracts/posts.js";
import { withResultTransaction, withTransaction } from "../../db/client.js";
import type { App, Deps } from "../../http/deps.js";
import { errorResponses, sendError } from "../../http/errors.js";
import { toPage } from "../../lib/pagination.js";
import Social, { type PostRow } from "./index.js";

export const socialRoutes = (app: App, deps: Deps): void => {
  const db = deps.database.db;
  const dtoPage = async (viewerId: string, lang: string, rows: readonly PostRow[], limit: number) => {
    const page = toPage(rows, limit, (p) => p.id);
    return { ...page, data: await Social.toPostDtos(db, deps.storage, viewerId, lang, page.data) };
  };

  app.post(
    "/posts",
    {
      schema: {
        tags: ["posts"],
        summary: "Post mit Bild und erledigtem Task erstellen (wird nach der Bildprüfung veröffentlicht)",
        body: CreatePostBody,
        response: { 201: PostDto, ...errorResponses(ErrorBody) }
      },
      config: { rateLimit: { max: 20, timeWindow: "1 minute" } }
    },
    async (req, reply) => {
      const result = await withResultTransaction(deps.database, (tx, sql) =>
        Social.createPost({ tx, sql, send: deps.send, storage: deps.storage, now: deps.now() }, req.user.id, req.body)
      );
      if (!result.ok) return sendError(reply, result.error);
      const [dto] = await Social.toPostDtos(db, deps.storage, req.user.id, req.user.language, [result.value]);
      return reply.status(201).send(dto!);
    }
  );

  app.get(
    "/feed",
    {
      schema: {
        tags: ["posts"],
        summary: "Feed: eigene und gefolgte Posts, chronologisch",
        querystring: FeedQuery,
        response: { 200: paged(PostDto), ...errorResponses(ErrorBody) }
      }
    },
    async (req) =>
      dtoPage(req.user.id, req.user.language, await Social.feed(db, req.user.id, req.query), req.query.limit)
  );

  app.get(
    "/users/:id/posts",
    {
      schema: {
        tags: ["posts"],
        params: IdParams,
        querystring: PageQuery,
        response: { 200: paged(PostDto), ...errorResponses(ErrorBody) }
      }
    },
    async (req) =>
      dtoPage(
        req.user.id,
        req.user.language,
        await Social.postsOfUser(db, req.user.id, req.params.id, req.query),
        req.query.limit
      )
  );

  app.get(
    "/posts/:id",
    { schema: { tags: ["posts"], params: IdParams, response: { 200: PostDto, ...errorResponses(ErrorBody) } } },
    async (req, reply) => {
      const post = await Social.getPost(db, req.user.id, req.params.id);
      if (!post) return sendError(reply, "post_not_found");
      const [dto] = await Social.toPostDtos(db, deps.storage, req.user.id, req.user.language, [post]);
      return dto ?? sendError(reply, "post_not_found");
    }
  );

  app.delete(
    "/posts/:id",
    {
      schema: {
        tags: ["posts"],
        summary: "Eigenen Post löschen",
        params: IdParams,
        response: { 204: z.null(), ...errorResponses(ErrorBody) }
      }
    },
    async (req, reply) => {
      const result = await withResultTransaction(deps.database, async (tx, sql) => {
        const deleted = await Social.deletePost(tx, req.user.id, req.params.id);
        if (deleted.ok && deleted.value.length > 0) await deps.send("media.delete", { keys: deleted.value }, sql);
        return deleted;
      });
      if (!result.ok) return sendError(reply, result.error);
      return reply.status(204).send(null);
    }
  );

  app.post(
    "/posts/:id/like",
    { schema: { tags: ["posts"], params: IdParams, response: { 200: LikeResponse, ...errorResponses(ErrorBody) } } },
    async (req, reply) => {
      const result = await withTransaction(deps.database, (tx) => Social.like(tx, req.user.id, req.params.id));
      return result.ok ? result.value : sendError(reply, result.error);
    }
  );

  app.delete(
    "/posts/:id/like",
    { schema: { tags: ["posts"], params: IdParams, response: { 200: LikeResponse, ...errorResponses(ErrorBody) } } },
    async (req, reply) => {
      const result = await withTransaction(deps.database, (tx) => Social.unlike(tx, req.user.id, req.params.id));
      return result.ok ? result.value : sendError(reply, result.error);
    }
  );
};
