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
export const shuffleForDay = (tasks = [], date = new Date()) => {
  const random = seededRandom(hashString(dayKey(date)));
  const result = [...tasks];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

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
