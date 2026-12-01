// Öffentliche Schnittstelle des Moduls sync (Offline-Sync mit WatermelonDB: task_runs in beide Richtungen, Katalog zum Gerät).
import { pull, pushRun } from "./sync.js";

export default { pull, pushRun };
