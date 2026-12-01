import { fromNodeHeaders } from "better-auth/node";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import type { Auth } from "./auth.js";

export type CurrentUser = {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly timezone: string;
  readonly language: "de" | "en";
};

declare module "fastify" {
  interface FastifyRequest {
    user: CurrentUser;
  }
}

export const CLIENT_IP_HEADER = "x-lifepoints-client-ip";

// Leitet /api/auth/* unverändert an better-auth weiter (Fetch-API Request/Response).
export const registerAuthHandler = (app: FastifyInstance, auth: Auth, baseUrl: string): void => {
  void app.register(async (scope) => {
    // better-auth liest den Body selbst (JSON und für Apple-Login form-urlencoded).
    scope.removeAllContentTypeParsers();
    scope.addContentTypeParser("*", { parseAs: "string" }, (_req, body, done) => done(null, body));

    scope.route({
      method: ["GET", "POST"],
      url: "/api/auth/*",
      schema: { hide: true },
      handler: async (request, reply) => {
        const url = new URL(request.url, baseUrl);
        const body = typeof request.body === "string" && request.body.length > 0 ? request.body : undefined;
        const headers = fromNodeHeaders(request.headers);
        // Client-IP für das Rate Limit von better-auth; von Fastify ermittelt (hinter Proxy über trustProxy)
        headers.set(CLIENT_IP_HEADER, request.ip);
        const response = await auth.handler(new Request(url, { method: request.method, headers, body }));
        reply.status(response.status);
        response.headers.forEach((value, key) => {
          if (key !== "set-cookie") reply.header(key, value);
        });
        const cookies = response.headers.getSetCookie();
        if (cookies.length > 0) reply.header("set-cookie", cookies);
        return reply.send(response.body ? Buffer.from(await response.arrayBuffer()) : null);
      }
    });
  });
};

// preHandler für geschützte Routen: prüft die better-auth-Session und setzt request.user.
export const createRequireUser =
  (auth: Auth) =>
  async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    if (!session) {
      return reply.status(401).send({ error: "unauthorized" });
    }
    if (!session.user.emailVerified) {
      return reply.status(403).send({ error: "email_not_verified" });
    }
    const u = session.user as typeof session.user & { timezone?: string | null; language?: string | null };
    request.user = {
      id: u.id,
      email: u.email,
      name: u.name,
      timezone: u.timezone ?? "Europe/Berlin",
      language: u.language === "en" ? "en" : "de"
    };
  };
