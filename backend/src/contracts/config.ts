import { z } from "zod";

// Öffentliche App-Konfiguration. Die Flag-Namen stehen in src/config/features.ts.
export const ConfigDto = z.object({
  features: z.record(z.string(), z.boolean())
});
export type ConfigDto = z.infer<typeof ConfigDto>;
