import { uuidv7 } from "uuidv7";

// UUIDv7: zeitlich sortierbar und auf dem Gerät erzeugbar (wichtig für den Offline-Sync).
export const newId = (): string => uuidv7();
