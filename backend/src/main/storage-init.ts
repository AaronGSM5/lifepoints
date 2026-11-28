import { parseEnv } from "../config/env.js";
import Media from "../modules/media/index.js";

// Lokale Entwicklung: legt den Bucket im S3-kompatiblen Speicher (RustFS) an.
const env = parseEnv(process.env);
const result = await Media.ensureBucket(env);
console.info(`[storage] Bucket ${env.S3_BUCKET}: ${result === "created" ? "angelegt" : "vorhanden"}`);
