import type { FastifyReply } from "fastify";

// Erwartbare Fehler (Result-Codes) → HTTP-Status. Alles andere ist 422 (fachlich abgelehnt).
const STATUS: Readonly<Record<string, number>> = {
  task_not_found: 404,
  run_not_found: 404,
  user_not_found: 404,
  post_not_found: 404,
  media_not_found: 404,
  quest_not_found: 404,
  task_already_active: 409,
  run_id_taken: 409,
  run_already_posted: 409,
  username_taken: 409,
  quest_already_claimed: 409,
  media_already_used: 409,
  daily_task_limit_reached: 429,
  daily_limit_reached: 429
};

export const statusFor = (code: string): number => STATUS[code] ?? 422;

export const sendError = (reply: FastifyReply, code: string) =>
  reply.status(statusFor(code) as 404).send({ error: code });

// Standard-Fehlerantworten für die OpenAPI-Beschreibung
export const errorResponses = <T>(body: T) => ({ 401: body, 403: body, 404: body, 409: body, 422: body, 429: body });
