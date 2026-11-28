import { z } from "zod";

// Verträge App ↔ Backend. Dieser Ordner hängt nur von zod ab, damit er später als eigenes Paket
// (z. B. @lifepoints/contracts) von der App genutzt werden kann.

export const Uuid = z.string().uuid();
export const IsoDateTime = z.iso.datetime({ offset: true });
export const LocalDate = z.iso.date();
export const Language = z.enum(["de", "en"]);
export const Tier = z.enum(["easy", "middle", "hard"]);

export const ErrorBody = z.object({
  error: z.string().describe("Maschinenlesbarer Fehlercode, z. B. task_already_active"),
  message: z.string().optional()
});

export const PageMeta = z.object({ nextCursor: Uuid.nullable(), hasNextPage: z.boolean() });
export const paged = <T extends z.ZodType>(item: T) => z.object({ data: z.array(item), pagination: PageMeta });

export const PageQuery = z.object({
  cursor: Uuid.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const IdParams = z.object({ id: Uuid });
