import { CategoryTones } from "@/constants/Colors";

// Reine Hilfsfunktionen für die Katalog-Varianten (ohne React, unit-getestet)

const FALLBACK_TONES = Object.values(CategoryTones);

export const taskCategories = (task) => {
  if (!task?.category) return [];
  return Array.isArray(task.category) ? task.category : [task.category];
};

// Erste Kategorie eines Tasks, nach ihr richten sich Farbe und Gruppe
export const primaryCategory = (task) => taskCategories(task)[0] ?? "other";

const hashString = (value) => {
  let hash = 0;
  for (const char of String(value)) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash;
};

// Farbton einer Kategorie; unbekannte Kategorien bekommen stabil einen Ton aus der Palette
export const categoryTone = (category) =>
  CategoryTones[category] ?? FALLBACK_TONES[hashString(category) % FALLBACK_TONES.length];

export const taskLp = (task) => Number(task?.lifepoints ?? task?.lp ?? 0);

// Kategorien in der Reihenfolge ihres ersten Auftretens, je mit Tasks, Anzahl und LP-Summe.
// Ein Task mit mehreren Kategorien erscheint in jeder seiner Gruppen.
export const groupByCategory = (tasks = []) => {
  const groups = new Map();
  for (const task of tasks) {
    for (const category of taskCategories(task)) {
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(task);
    }
  }
  return [...groups.entries()].map(([category, items]) => ({
    category,
    tasks: items,
    count: items.length,
    totalLp: items.reduce((sum, task) => sum + taskLp(task), 0),
    icon: items[0]?.icon
  }));
};

// Tasks nach ihrer ersten Kategorie sortiert, ohne Doppelte (für flache Darstellungen)
export const sortByCategory = (tasks = []) => {
  const order = groupByCategory(tasks).map((group) => group.category);
  return [...tasks].sort((a, b) => order.indexOf(primaryCategory(a)) - order.indexOf(primaryCategory(b)));
};

const dayKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// Stabiler Pseudo-Zufall (mulberry32), damit eine Reihenfolge über den Tag gleich bleibt
const seededRandom = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Mischt die Tasks für einen Kalendertag (lokale Zeit) immer gleich
// Mischt Tasks mit einem festen Startwert immer gleich
export const shuffleWithSeed = (tasks = [], seed = "") => {
  const random = seededRandom(hashString(seed));
  const result = [...tasks];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const shuffleForDay = (tasks = [], date = new Date()) => shuffleWithSeed(tasks, dayKey(date));

// „Task des Tages“: bevorzugt einen Task, der weder getrackt noch schon erledigt ist
export const pickTaskOfTheDay = (tasks = [], { date = new Date(), trackedIds, completedCounts } = {}) => {
  if (!tasks.length) return null;
  const shuffled = shuffleForDay(tasks, date);
  const fresh = shuffled.find((task) => !trackedIds?.has(String(task.id)) && !completedCounts?.[String(task.id)]);
  return fresh ?? shuffled[0];
};

// Bento-Raster: abwechselnd eine breite Kachel und zwei Paare halber Kacheln
export const buildBentoRows = (tasks = []) => {
  const rows = [];
  let index = 0;
  let step = 0;
  while (index < tasks.length) {
    const remaining = tasks.length - index;
    if (step % 3 === 0 || remaining === 1) {
      rows.push({ type: "wide", items: [tasks[index]] });
      index += 1;
    } else {
      rows.push({ type: "pair", items: tasks.slice(index, index + 2) });
      index += 2;
    }
    step += 1;
  }
  return rows;
};

// Wie oft jeder Task schon erledigt wurde (aus completedTaskIds im Store)
export const countCompletions = (completedTaskIds = []) =>
  completedTaskIds.reduce((counts, id) => {
    const key = String(id);
    counts[key] = (counts[key] ?? 0) + 1;
    return counts;
  }, {});

// Pfad: Tasks aufsteigend nach LP, bei Gleichstand nach Kategorie; Position pendelt links ↔ rechts
const PATH_OFFSETS = [0, 1, 2, 1];
export const buildPath = (tasks = []) =>
  sortByCategory(tasks)
    .map((task, order) => ({ task, order }))
    .sort((a, b) => taskLp(a.task) - taskLp(b.task) || a.order - b.order)
    .map(({ task }, index) => ({ task, step: index + 1, offset: PATH_OFFSETS[index % PATH_OFFSETS.length] }));

export const padNumber = (value) => String(value).padStart(2, "0");

export const chunk = (items = [], size = 1) => {
  const result = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
};

// Tabelle: sortiert nach LP, Titel, Kategorie oder Anzahl Abschlüsse; bei Gleichstand nach Titel
const SORT_VALUES = {
  lp: (task) => taskLp(task),
  title: (task, ctx) => ctx.translate(task.title),
  category: (task, ctx) => ctx.translate(primaryCategory(task)),
  done: (task, ctx) => ctx.completedCounts?.[String(task.id)] ?? 0
};
export const sortTasks = (tasks = [], key = "lp", direction = "desc", ctx = {}) => {
  const context = { translate: (value) => String(value ?? ""), ...ctx };
  const valueOf = SORT_VALUES[key] ?? SORT_VALUES.lp;
  const sign = direction === "asc" ? 1 : -1;
  const compare = (a, b) => (typeof a === "number" ? a - b : String(a).localeCompare(String(b)));
  return [...tasks].sort(
    (a, b) =>
      sign * compare(valueOf(a, context), valueOf(b, context)) ||
      context.translate(a.title).localeCompare(context.translate(b.title))
  );
};

// Bingo: size × size Felder; fehlende Tasks werden zu Jokern (gelten als erledigt), der erste ab Feld 5
export const buildBingoBoard = (tasks = [], size = 4) => {
  const total = size * size;
  const cells = tasks.slice(0, total).map((task) => ({ type: "task", task }));
  let jokerIndex = Math.min(size + 1, cells.length);
  while (cells.length < total) {
    cells.splice(jokerIndex, 0, { type: "joker" });
    jokerIndex = cells.length;
  }
  return cells;
};

// Alle vollständigen Linien (Zeilen, Spalten, beide Diagonalen) als Listen von Feld-Indizes
export const bingoLines = (cells = [], isDone = () => false, size = 4) => {
  const lines = [];
  for (let r = 0; r < size; r += 1) lines.push(Array.from({ length: size }, (_, c) => r * size + c));
  for (let c = 0; c < size; c += 1) lines.push(Array.from({ length: size }, (_, r) => r * size + c));
  lines.push(Array.from({ length: size }, (_, i) => i * size + i));
  lines.push(Array.from({ length: size }, (_, i) => i * size + (size - 1 - i)));
  const done = (index) => cells[index]?.type === "joker" || (cells[index] && isDone(cells[index].task));
  return lines.filter((line) => line.every(done));
};

// Orbit: bis zu 6 Tasks auf dem inneren Ring, der Rest außen; Winkel gleichmäßig, Start oben
export const buildOrbit = (tasks = [], innerCount = 6) => {
  const inner = tasks.slice(0, innerCount);
  const outer = tasks.slice(innerCount);
  const place = (list, ring) =>
    list.map((task, index) => ({ task, ring, angle: -Math.PI / 2 + (index * 2 * Math.PI) / list.length }));
  return [...place(inner, 0), ...place(outer, 1)];
};

// Treemap: Kategorien als Blöcke, Tasks in Zeilen zu höchstens drei; Gewicht = LP
export const buildTreemap = (tasks = [], perRow = 3) =>
  groupByCategory(tasks).map((group) => ({
    ...group,
    rows: chunk(group.tasks, perRow).map((row) => ({
      weight: row.reduce((sum, task) => sum + taskLp(task), 0),
      items: row
    }))
  }));
