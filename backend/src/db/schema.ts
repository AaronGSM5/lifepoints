// Sammelt die Tabellen aller Module für Drizzle (Client und Migrationen).
// Jedes Modul besitzt seine Tabellen; andere Module greifen nur über dessen exportierte Funktionen darauf zu.
export * from "../modules/auth/schema.js";
export * from "../modules/media/schema.js";
export * from "../modules/points/schema.js";
export * from "../modules/runs/schema.js";
export * from "../modules/social/schema.js";
export * from "../modules/tasks/schema.js";
export * from "../modules/users/schema.js";
