#!/usr/bin/env node
// TDD-Wächter für den Ablauf in .claude/skills/tdd/SKILL.md.
//
// Zustand steht in der Git-History als Commit-Trailer (überlebt neue Sessions und Container):
//   TDD-Freeze: <feature>    Tests sind eingefroren (Schritt 4)
//   TDD-Unfreeze: <grund>    Vom User angewiesene Teständerung beginnt (danach neuer TDD-Freeze)
//   TDD-Done: <feature>      User hat Schritt 7 abgenommen, Freeze endet
//
// Modi:
//   pre-edit  PreToolUse-Hook (Edit/Write/...): blockiert Änderungen an eingefrorenen Dateien
//   stop      Stop-Hook: blockiert das Beenden, wenn eingefrorene Dateien geändert wurden (auch per Bash)
//   report    Für Schritt 6/7 und CI: zeigt Freeze-Stand, Verstöße und Produktions-Diff (Exit 1 bei Verstoß)
//             Optionen: --base <ref> (Standard: merge-base mit origin/develop)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

// Eingefroren: Tests und alles, womit sich ein Test grün machen ließe, ohne ihn selbst zu ändern
const PROTECTED = [
  /\.test\.[cm]?[jt]sx?$/, // *.test.js(x), *.test.ts, *.int.test.ts
  /(^|\/)__tests__\//,
  /(^|\/)__mocks__\//,
  /^backend\/src\/test\//, // Test-Helfer, globalSetup
  /^frontend\/jest\.(config|setup|globalSetup)\.js$/,
  /^backend\/vitest\.config\.ts$/,
  // Der Wächter selbst
  /^\.claude\/hooks\//,
  /^\.claude\/settings\.json$/,
  /^\.claude\/skills\/tdd\//,
  /^\.claude\/rules\/tdd-workflow\.md$/,
  /^\.github\/workflows\/tdd-guard\.yml$/
];

// Nicht eingefroren, aber in Schritt 6/7 genau ansehen (können Testläufe beeinflussen)
const WATCHED = [/(^|\/)package\.json$/, /(^|\/)(babel|metro)\.config\.js$/, /(^|\/)[jt]sconfig(\.[\w-]+)?\.json$/];

const MARKER = /^TDD-(Freeze|Unfreeze|Done):[ \t]*(.*)$/gm;

const isProtected = (file) => PROTECTED.some((re) => re.test(file));
const isWatched = (file) => WATCHED.some((re) => re.test(file));

const findRoot = () => {
  try {
    return execFileSync("git", ["rev-parse", "--show-toplevel"], {
      cwd: process.env.CLAUDE_PROJECT_DIR || process.cwd(),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
  } catch {
    return null;
  }
};

const root = findRoot();
const git = (...args) =>
  execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    maxBuffer: 64 * 1024 * 1024
  });
// Ohne trim: Porcelain-Ausgaben beginnen mit einer Leerspalte, die zum Format gehört
const tryGitRaw = (...args) => {
  try {
    return git(...args);
  } catch {
    return null;
  }
};
const tryGit = (...args) => tryGitRaw(...args)?.trim() ?? null;

const argValue = (name) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : undefined;
};

// Nur Commits dieses Branches betrachten, damit alte Freezes aus develop nicht weiterwirken
const resolveBase = () => {
  const explicit = argValue("--base") || process.env.TDD_BASE;
  if (explicit) return tryGit("merge-base", "HEAD", explicit) || explicit;
  return tryGit("merge-base", "HEAD", "origin/develop");
};

const readCommits = (base) => {
  const range = base ? [`${base}..HEAD`] : ["--max-count=500", "HEAD"];
  // --no-renames: ein in Produktionscode umbenannter Test zählt als gelöschter Test
  const out = tryGit(
    "log",
    "--reverse",
    "--no-merges",
    "--no-renames",
    "--format=%x1e%H%x1f%s%x1f%B%x1f",
    "--name-only",
    ...range
  );
  if (!out) return [];
  return out
    .split("\x1e")
    .filter(Boolean)
    .map((chunk) => {
      const [sha, subject, body, names = ""] = chunk.split("\x1f");
      const markers = [...body.matchAll(MARKER)].map((m) => ({ type: m[1], text: m[2].trim() }));
      return {
        sha,
        subject,
        markers,
        files: names
          .split("\n")
          .map((f) => f.trim())
          .filter(Boolean)
      };
    });
};

const workingTreeChanges = () => {
  const out = tryGitRaw("status", "--porcelain=v1", "-uall", "--no-renames") ?? "";
  return out
    .split("\n")
    .filter(Boolean)
    .map((line) => line.slice(3))
    .map((f) => f.replace(/^"|"$/g, ""));
};

// Commits der Reihe nach durchgehen: Wurde während eines Freezes eine geschützte Datei geändert?
const analyze = () => {
  const base = resolveBase();
  const commits = readCommits(base);
  let freeze = null;
  const violations = [];
  for (const commit of commits) {
    if (commit.markers.length > 0) {
      // Commits mit Marker sind die Übergänge selbst und deshalb erlaubt; sie stehen alle im Report
      for (const marker of commit.markers) {
        freeze = marker.type === "Freeze" ? { sha: commit.sha, feature: marker.text } : null;
      }
      continue;
    }
    if (!freeze) continue;
    for (const file of commit.files.filter(isProtected)) {
      violations.push({ where: `Commit ${commit.sha.slice(0, 8)} „${commit.subject}“`, file });
    }
  }
  if (freeze) {
    for (const file of [...new Set(workingTreeChanges())].filter(isProtected)) {
      violations.push({ where: "nicht committet", file });
    }
  }
  return { base, commits, freeze, violations };
};

const readStdin = () => {
  try {
    return JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    return {};
  }
};

const formatViolations = (violations) => violations.map((v) => `  - ${v.file} (${v.where})`).join("\n");

const HOW_TO_FIX =
  "Eingefrorene Dateien dürfen nur auf ausdrückliche Anweisung des Users geändert werden " +
  "(Skill tdd: „Eingefrorener Test ist falsch“). Änderung zurücknehmen, z. B. " +
  "`git checkout <freeze-sha> -- <datei>`, und nur Produktionscode anpassen. " +
  "Ist ein Test wirklich falsch: stoppen, begründen und auf die Anweisung des Users warten.";

const preEdit = () => {
  const input = readStdin();
  const target = input.tool_input?.file_path || input.tool_input?.notebook_path;
  if (!target) return 0;
  const file = path
    .relative(root, path.resolve(input.cwd || root, target))
    .split(path.sep)
    .join("/");
  if (file.startsWith("..") || !isProtected(file)) return 0;
  const { freeze } = analyze();
  if (!freeze) return 0;
  process.stderr.write(
    `TDD-Freeze aktiv seit ${freeze.sha.slice(0, 8)} (${freeze.feature}): ${file} ist eingefroren.\n${HOW_TO_FIX}\n`
  );
  return 2;
};

const stop = () => {
  const input = readStdin();
  const { freeze, violations } = analyze();
  if (!freeze || violations.length === 0) return 0;
  const message = `TDD-Freeze ${freeze.sha.slice(0, 8)} (${freeze.feature}) verletzt, eingefrorene Dateien geändert:\n${formatViolations(violations)}\n${HOW_TO_FIX}`;
  if (input.stop_hook_active) {
    // Nicht endlos blockieren: dem User sichtbar warnen
    process.stdout.write(JSON.stringify({ systemMessage: `⚠️ ${message}` }));
    return 0;
  }
  process.stderr.write(`${message}\n`);
  return 2;
};

const report = () => {
  const { base, commits, freeze, violations } = analyze();
  const lines = [];
  lines.push(`Basis: ${base ? base.slice(0, 8) : "keine (letzte 500 Commits)"}`);
  const markerCommits = commits.filter((c) => c.markers.length > 0);
  lines.push("", "TDD-Marker auf diesem Branch:");
  if (markerCommits.length === 0) lines.push("  (keine)");
  for (const c of markerCommits) {
    for (const m of c.markers) lines.push(`  ${c.sha.slice(0, 8)}  TDD-${m.type}: ${m.text}`);
  }
  lines.push(
    "",
    `Status: ${freeze ? `eingefroren seit ${freeze.sha.slice(0, 8)} (${freeze.feature})` : "kein aktiver Freeze"}`
  );

  lines.push(
    "",
    violations.length
      ? `❌ Verstöße (${violations.length}):\n${formatViolations(violations)}`
      : "✅ Keine eingefrorene Datei nach einem Freeze geändert."
  );

  const lastFreeze = [...markerCommits].reverse().find((c) => c.markers.some((m) => m.type === "Freeze"));
  if (lastFreeze) {
    const changed = (tryGit("diff", "--name-only", lastFreeze.sha) ?? "").split("\n").filter(Boolean);
    const watched = changed.filter(isWatched);
    if (watched.length)
      lines.push(
        "",
        `⚠️ Seit dem letzten Freeze geändert, bitte ansehen:\n${watched.map((f) => `  - ${f}`).join("\n")}`
      );
    const stat = tryGitRaw("diff", "--stat", lastFreeze.sha, "--", ".", ...PROTECTED_PATHSPECS);
    lines.push(
      "",
      `Produktionscode seit ${lastFreeze.sha.slice(0, 8)} (git diff ${lastFreeze.sha.slice(0, 8)}):`,
      stat?.trimEnd() || "  (keine Änderungen)"
    );
  }
  process.stdout.write(`${lines.join("\n")}\n`);
  return violations.length ? 1 : 0;
};

// Für den Diff des Produktionscodes: geschützte Dateien ausblenden
const PROTECTED_PATHSPECS = [
  ":(exclude,glob)**/*.test.*",
  ":(exclude,glob)**/__tests__/**",
  ":(exclude,glob)**/__mocks__/**",
  ":(exclude)backend/src/test",
  ":(exclude).claude",
  ":(exclude).github"
];

const main = () => {
  if (!root) return 0; // Kein Git-Repo: nichts zu bewachen
  const mode = process.argv[2] || "report";
  if (mode === "pre-edit") return preEdit();
  if (mode === "stop") return stop();
  if (mode === "report") return report();
  process.stderr.write(`Unbekannter Modus: ${mode}\n`);
  return 1;
};

process.exitCode = main();
