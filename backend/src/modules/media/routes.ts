import { ErrorBody } from "../../contracts/common.js";
import { CreateUploadBody, CreateUploadResponse } from "../../contracts/media.js";
import type { App, Deps } from "../../http/deps.js";
import { errorResponses } from "../../http/errors.js";
import Media from "./index.js";

export const mediaRoutes = (app: App, deps: Deps): void => {
  app.post(
    "/media/uploads",
    {
      schema: {
        tags: ["media"],
        summary: "Signierte Upload-URL holen; die App lädt direkt in den Speicher hoch",
        body: CreateUploadBody,
        response: { 201: CreateUploadResponse, ...errorResponses(ErrorBody) }
      },
      config: { rateLimit: { max: 30, timeWindow: "1 minute" } }
    },
    async (req, reply) => {
      const created = await Media.createUpload(deps.database.db, deps.storage, { ownerId: req.user.id, ...req.body });
      return reply.status(201).send({
        mediaId: created.mediaId,
        upload: { url: created.upload.url, fields: { ...created.upload.fields } },
        maxBytes: created.maxBytes,
        expiresAt: created.upload.expiresAt.toISOString()
      });
    }
  );
};
