import type {
  FastifyInstance,
  RawReplyDefaultExpression,
  RawRequestDefaultExpression,
  RawServerDefault
} from "fastify";
import type { FastifyBaseLogger } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";

import type { Env } from "../config/env.js";
import type { Database } from "../db/client.js";
import type { SendJob } from "../jobs/queue.js";
import type { Auth } from "../modules/auth/index.js";
import type { Storage } from "../modules/media/index.js";
import type { Moderate } from "../modules/moderation/index.js";

// Alles, was Routen an Effekten brauchen, kommt als Parameter (kein DI-Container).
export type Deps = {
  readonly env: Env;
  readonly database: Database;
  readonly send: SendJob;
  readonly storage: Storage;
  readonly auth: Auth;
  readonly moderate: Moderate;
  readonly now: () => Date;
};

export type App = FastifyInstance<
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  FastifyBaseLogger,
  ZodTypeProvider
>;
