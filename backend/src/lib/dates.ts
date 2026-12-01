// Reine Datumsfunktionen. Ein „Tag“ ist ein Kalenderdatum (YYYY-MM-DD) in der Zeitzone des Users.
export type LocalDate = string;

const formatters = new Map<string, Intl.DateTimeFormat>();
const formatterFor = (timeZone: string): Intl.DateTimeFormat => {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
    formatters.set(timeZone, f);
  }
  return f;
};

export const isValidTimeZone = (timeZone: string): boolean => {
  try {
    formatterFor(timeZone);
    return true;
  } catch {
    return false;
  }
};

export const toLocalDate = (instant: Date, timeZone: string): LocalDate => formatterFor(timeZone).format(instant);

const parse = (day: LocalDate): Date => new Date(`${day}T00:00:00Z`);
const format = (d: Date): LocalDate => d.toISOString().slice(0, 10);

export const addDays = (day: LocalDate, days: number): LocalDate => {
  const d = parse(day);
  d.setUTCDate(d.getUTCDate() + days);
  return format(d);
};

// Montag der Woche (ISO-Woche), in der `day` liegt.
export const startOfWeek = (day: LocalDate): LocalDate => {
  const weekday = (parse(day).getUTCDay() + 6) % 7; // Mo = 0 … So = 6
  return addDays(day, -weekday);
};
