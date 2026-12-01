import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { sql } from "drizzle-orm";
import Fastify, { type FastifyError } from "fastify";
import {
  hasZodFastifySchemaValidationErrors,
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider
} from "fastify-type-provider-zod";

import type { FeatureName } from "../config/features.js";
import { ConfigDto } from "../contracts/config.js";
import Auth from "../modules/auth/index.js";
import { mediaRoutes } from "../modules/media/routes.js";
import { questRoutes } from "../modules/quests/routes.js";
import { runRoutes } from "../modules/runs/routes.js";
import { socialRoutes } from "../modules/social/routes.js";
import { syncRoutes } from "../modules/sync/routes.js";
import { taskRoutes } from "../modules/tasks/routes.js";
import { userRoutes } from "../modules/users/routes.js";
import type { App, Deps } from "./deps.js";

export const API_PREFIX = "/api/v1";

type Routes = (app: App, deps: Deps) => void;

// Module, die nur mit aktivem Feature Flag registriert werden. Ist das Flag aus, existieren die Routen
// nicht (404) und tauchen auch nicht in der OpenAPI-Beschreibung auf.
const FEATURE_ROUTES: readonly (readonly [Routes, FeatureName])[] = [[questRoutes, "quests"]];
const CORE_ROUTES: readonly Routes[] = [taskRoutes, runRoutes, userRoutes, socialRoutes, mediaRoutes, syncRoutes];

export const buildApp = async (deps: Deps): Promise<App> => {
  const { env } = deps;
  const app = Fastify({
    logger:
      env.NODE_ENV === "test"
        ? false
        : {
            level: env.LOG_LEVEL,
            redact: ["req.headers.authorization", "req.headers.cookie"],
            ...(env.NODE_ENV === "development" ? { transport: { target: "pino-pretty" } } : {})
          },
    trustProxy: env.NODE_ENV === "production",
    bodyLimit: 256 * 1024
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      return reply.status(400).send({ error: "validation_failed", message: error.message });
    }
    if (error.statusCode && error.statusCode < 500) {
      return reply
        .status(error.statusCode)
        .send({ error: error.code?.toLowerCase() ?? "bad_request", message: error.message });
    }
    request.log.error(error);
    return reply.status(500).send({ error: "internal_error" });
  });

  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, {
    // Native Apps senden keinen Origin; Browser (Expo Web) nur von bekannten Origins
    origin: env.TRUSTED_ORIGINS.length > 0 ? env.TRUSTED_ORIGINS : env.NODE_ENV !== "production",
    credentials: true
  });
  await app.register(rateLimit, { global: true, max: env.NODE_ENV === "test" ? 10_000 : 300, timeWindow: "1 minute" });

  await app.register(swagger, {
    openapi: {
      info: {
        title: "LifePoints API",
        version: "2.0.0",
        description: "MVP-Backend. Auth-Endpunkte (better-auth) liegen unter /api/auth/*."
      },
      components: { securitySchemes: { session: { type: "apiKey", in: "cookie", name: "better-auth.session_token" } } },
      security: [{ session: [] }]
    },
    transform: jsonSchemaTransform
  });
  if (env.NODE_ENV !== "production") await app.register(swaggerUi, { routePrefix: "/docs" });

  app.get("/health", { schema: { hide: true } }, async () => ({ status: "ok" }));
  app.get("/health/ready", { schema: { hide: true } }, async (_req, reply) => {
    await deps.database.db.execute(sql`select 1`);
    return reply.send({ status: "ready" });
  });

  Auth.registerAuthHandler(app, deps.auth, env.BETTER_AUTH_URL);

  // Öffentlich, weil die App die Flags schon vor dem Login braucht (z. B. für das Onboarding).
  app.get(
    `${API_PREFIX}/config`,
    { schema: { tags: ["config"], summary: "Feature Flags der App", security: [], response: { 200: ConfigDto } } },
    async (_req, reply) => reply.header("cache-control", "public, max-age=300").send({ features: env.features })
  );

  const requireUser = Auth.createRequireUser(deps.auth);
  await app.register(
    async (api) => {
      const scoped = api.withTypeProvider<ZodTypeProvider>();
      scoped.addHook("preHandler", requireUser);
      const enabled = FEATURE_ROUTES.filter(([, feature]) => env.features[feature]).map(([routes]) => routes);
      for (const routes of [...CORE_ROUTES, ...enabled]) {
        routes(scoped, deps);
      }
    },
    { prefix: API_PREFIX }
  );

  return app;
};
