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

// ── Serie 3 ──────────────────────────────────────────────────────────────

// Geschätzte Dauer in Minuten; ohne Angabe aus den LP abgeleitet (50 LP → 5, 75 → 10, 100 → 15)
export const taskMinutes = (task) => {
  const minutes = Number(task?.estimatedMinutes);
  if (minutes > 0) return minutes;
  return Math.max(5, Math.round((taskLp(task) - 25) / 5));
};

export const sumMinutes = (tasks = []) => tasks.reduce((sum, task) => sum + taskMinutes(task), 0);
export const sumLp = (tasks = []) => tasks.reduce((sum, task) => sum + taskLp(task), 0);

// Zeitbudget: füllt die verfügbaren Minuten gierig mit dem besten LP-pro-Minute-Verhältnis
export const fitTimeBudget = (tasks = [], budget = 15) => {
  const ranked = tasks
    .map((task, order) => ({ task, order, minutes: taskMinutes(task) }))
    .sort(
      (a, b) =>
        taskLp(b.task) / b.minutes - taskLp(a.task) / a.minutes || taskLp(b.task) - taskLp(a.task) || a.order - b.order
    );
  const picked = [];
  let used = 0;
  for (const entry of ranked) {
    if (used + entry.minutes > budget) continue;
    picked.push(entry.task);
    used += entry.minutes;
  }
  return { tasks: picked, minutes: used, lp: sumLp(picked) };
};

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

// Montag der Woche (lokale Zeit) als Startwert für den Wochenplan
const startOfWeek = (date) => {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
};

// Wochenplan: sieben Tage ab Montag, jeder mit perDay Tasks; die Woche ist stabil gemischt
export const buildWeekPlan = (tasks = [], date = new Date(), perDay = 3) => {
  const monday = startOfWeek(date);
  const shuffled = shuffleWithSeed(tasks, `week_${dayKey(monday)}`);
  const count = Math.min(perDay, shuffled.length);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    const items = Array.from({ length: count }, (_, k) => shuffled[(index * count + k) % shuffled.length]);
    return { date: day, weekday: index, isToday: dayKey(day) === dayKey(date), isPast: day < startOfDay(date), tasks: items };
  });
};

// Abfahrtstafel: ab der nächsten vollen 10 Minuten, jede „Abfahrt“ nach der Dauer der vorigen
export const buildDepartures = (tasks = [], now = new Date(), count = 8) => {
  const order = groupByCategory(tasks).map((group) => group.category);
  const start = new Date(now);
  start.setSeconds(0, 0);
  start.setMinutes(Math.ceil((start.getMinutes() + 1) / 10) * 10);
  let time = start.getTime();
  return shuffleForDay(tasks, now)
    .slice(0, count)
    .map((task) => {
      const entry = { task, time: new Date(time), platform: order.indexOf(primaryCategory(task)) + 1 };
      time += taskMinutes(task) * 60 * 1000;
      return entry;
    });
};

export const formatClock = (date) =>
  `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

// Garten: 0 Samen, 1 Keimling (1×), 2 Knospe (2–4×), 3 Blüte (ab 5×)
export const plantStage = (count = 0) => {
  if (count <= 0) return 0;
  if (count < 2) return 1;
  if (count < 5) return 2;
  return 3;
};

// Balance: Erledigungen und ausprobierte Tasks je Kategorie; weakest = Kategorie mit den wenigsten Erledigungen
export const categoryBalance = (groups = [], completedCounts = {}) => {
  const rows = groups.map((group) => {
    const counts = group.tasks.map((task) => completedCounts[String(task.id)] ?? 0);
    return {
      category: group.category,
      tasks: group.tasks,
      total: group.count,
      done: counts.reduce((sum, value) => sum + value, 0),
      tried: counts.filter((value) => value > 0).length
    };
  });
  const max = Math.max(1, ...rows.map((row) => row.done));
  const withShare = rows.map((row) => ({ ...row, share: row.done / max }));
  const weakest = withShare.reduce((low, row) => (!low || row.done < low.done ? row : low), null);
  return { rows: withShare, weakest };
};

// Waben: Reihen abwechselnd mit wide und wide − 1 Zellen
export const buildHoneycomb = (tasks = [], wide = 4) => {
  const rows = [];
  let index = 0;
  while (index < tasks.length) {
    const size = rows.length % 2 === 0 ? wide : wide - 1;
    rows.push(tasks.slice(index, index + size));
    index += size;
  }
  return rows;
};

const normalize = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

// Suche über Titel, Kategorie und Beschreibung; Titel-Anfang vor Titel-Treffer vor Kategorie vor Beschreibung
export const searchTasks = (tasks = [], query = "", translate = (value) => String(value ?? "")) => {
  const needle = normalize(query);
  if (!needle) return tasks;
  return tasks
    .map((task, order) => {
      const title = normalize(translate(task.title));
      const categories = taskCategories(task).map((category) => normalize(translate(`categories.${category}`, category)));
      let rank = -1;
      if (title.startsWith(needle)) rank = 0;
      else if (title.includes(needle)) rank = 1;
      else if (categories.some((category) => category.includes(needle))) rank = 2;
      else if (normalize(translate(task.description)).includes(needle)) rank = 3;
      return { task, order, rank };
    })
    .filter((entry) => entry.rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .map((entry) => entry.task);
};

// Stimmungen und die Kategorien, die zu ihnen passen
export const MOODS = [
  { key: "energetic", icon: "fire", categories: ["health"] },
  { key: "calm", icon: "moon", categories: ["selfcare"] },
  { key: "social", icon: "heart", categories: ["social"] },
  { key: "focused", icon: "target", categories: ["digital"] },
  { key: "curious", icon: "star", categories: ["special"] }
];

// Tasks zu einer Stimmung; passt keiner, kommen alle (fallback = true)
export const tasksForMood = (tasks = [], moodKey) => {
  const mood = MOODS.find((entry) => entry.key === moodKey);
  const matches = mood ? tasks.filter((task) => taskCategories(task).some((c) => mood.categories.includes(c))) : [];
  return matches.length ? { tasks: matches, fallback: false } : { tasks, fallback: true };
};

// Duell: Der Favorit bleibt, bis er verliert; order ist die gemischte Reihenfolge
export const startDuel = (tasks = [], seed = "") => {
  const order = shuffleWithSeed(tasks, seed);
  return { order, champion: order[0] ?? null, index: 1, rounds: 0 };
};

export const duelChallenger = (state) => state.order[state.index] ?? null;

export const advanceDuel = (state, winner) => {
  const challenger = duelChallenger(state);
  if (!challenger) return state;
  return {
    ...state,
    champion: winner === "challenger" ? challenger : state.champion,
    index: state.index + 1,
    rounds: state.rounds + 1
  };
};

// Türchen: count Türen pro Monat; Tür n öffnet sich ab dem n-ten Tag. Gemischt pro Monat.
export const buildDoors = (tasks = [], date = new Date(), count = 24) => {
  if (!tasks.length) return [];
  const shuffled = shuffleWithSeed(tasks, `doors_${date.getFullYear()}_${date.getMonth()}`);
  const today = date.getDate();
  return Array.from({ length: count }, (_, index) => {
    const number = index + 1;
    return {
      number,
      task: shuffled[index % shuffled.length],
      state: number < today ? "past" : number === today ? "today" : "locked"
    };
  });
};

// Coach-Chat: nächster Vorschlag, ohne schon gezeigte Tasks; mode shorter/more schränkt relativ zum aktuellen ein
export const pickSuggestion = (tasks = [], { seen = [], current = null, mode = "any", random = Math.random } = {}) => {
  const seenIds = new Set(seen.map(String));
  let pool = tasks.filter((task) => !seenIds.has(String(task.id)));
  if (!pool.length) pool = tasks.filter((task) => task.id !== current?.id);
  if (current && mode === "shorter") {
    const shorter = pool.filter((task) => taskMinutes(task) < taskMinutes(current));
    if (shorter.length) pool = shorter;
  }
  if (current && mode === "more") {
    const more = pool.filter((task) => taskLp(task) > taskLp(current));
    if (more.length) pool = more;
  }
  if (!pool.length) return current;
  return pool[Math.floor(random() * pool.length) % pool.length];
};

// Playlist: Minuten als „m:ss“-Dauer und Gesamtlänge als „x Min.“
export const formatTrackLength = (minutes) => `${minutes}:00`;
