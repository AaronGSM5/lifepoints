import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// Architekturregel „keine Importzyklen zwischen Modulen“ (backend/CLAUDE.md) als Test,
// damit die CI einen neuen Zyklus meldet statt erst ein Absturz beim Start.
const modulesDir = fileURLToPath(new URL("../modules/", import.meta.url));

// Erfasst relative Importe: `from "…"`, `import "…"` und dynamisch `import("…")`, auch `import type`
// (strenger als die Laufzeit). Das Zielmodul ergibt sich aus dem aufgelösten Pfad, so zählen
// auch Importe aus Unterordnern eines Moduls (`../../x/…`).
const relativeImport = /(?:from\s+|import\s*\(?\s*)["'](\.{1,2}\/[^"']*)["']/g;

const targetModule = (file: string, specifier: string): string | undefined => {
  const [target] = relative(modulesDir, resolve(dirname(file), specifier)).split(sep);
  return target && target !== ".." ? target : undefined;
};

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts") ? [path] : [];
  });

const moduleGraph = (): Map<string, Set<string>> => {
  const graph = new Map<string, Set<string>>();
  for (const entry of readdirSync(modulesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const targets = new Set<string>();
    for (const file of sourceFiles(join(modulesDir, entry.name))) {
      for (const match of readFileSync(file, "utf8").matchAll(relativeImport)) {
        const target = targetModule(file, match[1]!);
        if (target && target !== entry.name) targets.add(target);
      }
    }
    graph.set(entry.name, targets);
  }
  return graph;
};

// Tiefensuche; gibt jeden gefundenen Zyklus als Pfad zurück, z. B. „users → social → users“.
const findCycles = (graph: ReadonlyMap<string, ReadonlySet<string>>): string[] => {
  const cycles: string[] = [];
  const done = new Set<string>();
  const visit = (node: string, path: readonly string[]): void => {
    const start = path.indexOf(node);
    if (start !== -1) {
      cycles.push([...path.slice(start), node].join(" → "));
      return;
    }
    if (done.has(node)) return;
    for (const next of graph.get(node) ?? []) visit(next, [...path, node]);
    done.add(node);
  };
  for (const node of graph.keys()) visit(node, []);
  return cycles;
};

describe("Modulgraph", () => {
  it("findet die Module und ihre Importe", () => {
    const graph = moduleGraph();
    expect(graph.size).toBeGreaterThan(5);
    expect(graph.get("social")).toContain("users");
  });

  it("erkennt einen Zyklus", () => {
    const graph = new Map([
      ["a", new Set(["b"])],
      ["b", new Set(["c"])],
      ["c", new Set(["a"])]
    ]);
    expect(findCycles(graph)).toEqual(["a → b → c → a"]);
  });

  it("hat keine Importzyklen zwischen Modulen", () => {
    expect(findCycles(moduleGraph())).toEqual([]);
  });
});
