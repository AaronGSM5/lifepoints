import { z } from "zod";

import { IsoDateTime, Uuid } from "./common.js";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ImageContentType = z.enum(["image/jpeg", "image/png", "image/webp"]);
export const MediaPurpose = z.enum(["avatar", "post"]);

export const CreateUploadBody = z.object({ purpose: MediaPurpose, contentType: ImageContentType });

export const CreateUploadResponse = z.object({
  mediaId: Uuid,
  // multipart/form-data POST an `url` mit allen `fields` und zuletzt dem Feld `file`
  upload: z.object({ url: z.string().url(), fields: z.record(z.string(), z.string()) }),
  maxBytes: z.number().int(),
  expiresAt: IsoDateTime
});

export const ImageDto = z.object({
  url: z.string().url(),
  thumbUrl: z.string().url(),
  width: z.number().int().nullable(),
  height: z.number().int().nullable()
});
export type ImageDto = z.infer<typeof ImageDto>;
