#!/usr/bin/env node
/**
 * Build the generated folders of the managed plugins from `knowledge/`.
 *
 * An installed plugin gets only its own folder, so two plugins cannot share files at run
 * time. What they share is therefore written once under `knowledge/` and copied into each
 * plugin by this script. The copies are committed — Claude Code and the plugin directory
 * install straight from the repository — and are never edited by hand.
 *
 *   knowledge/wiki/    → plugins/<plugin>/docs/wiki/
 *   knowledge/docs/    → plugins/<plugin>/docs/
 *   knowledge/skills/  → plugins/<plugin>/skills/
 *   knowledge/hooks/   → plugins/<plugin>/hooks/
 *
 * `knowledge/plugins.json` lists the plugins built this way:
 *   canonical       the plugin whose name the source is written with (`hello-retail`)
 *   excludeSkills   skill directories a plugin does not carry
 *   hooks           false for a plugin that carries no hooks/ folder (default: it does). The
 *                   plugin directory refuses command hooks, so `hello-retail` ships none.
 *
 * The copy is plain: no filtering inside files. The one rewrite is the plugin's own name,
 * which Claude Code bakes into tool and skill names. In every plugin but the canonical one,
 *   plugin_<canonical>_   becomes   plugin_<plugin>_     (mcp__plugin_<plugin>_<server>__…)
 *   <canonical>:<skill>   becomes   <plugin>:<skill>     (the skill's namespaced name)
 *
 * Usage:  node scripts/sync-plugins.mjs            write the generated folders
 *         node scripts/sync-plugins.mjs --check    change nothing; exit 1 if a generated
 *                                                  folder differs from what would be written
 */
import {
  chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, rmdirSync, statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const SOURCE = join(ROOT, "knowledge");
const PLUGINS_DIR = join(ROOT, "plugins");
const CHECK = process.argv.includes("--check");

/** Source folder → folder inside the plugin. Order matters only for the report. */
const MAPPING = [
  ["wiki", "docs/wiki"],
  ["docs", "docs"],
  ["skills", "skills"],
  ["hooks", "hooks"],
];
/** The folders this script owns in a plugin: everything in them is generated. */
const GENERATED_ROOTS = ["docs", "skills", "hooks"];
const NOTICE = "GENERATED.txt";
/** OS and editor noise that is never source and never counts as a stray file. */
const NOISE = /^(?:\.DS_Store|Thumbs\.db|desktop\.ini)$/;

const rel = (p) => relative(ROOT, p) || ".";
const posix = (p) => p.split("\\").join("/");

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    if (NOISE.test(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const config = JSON.parse(readFileSync(join(SOURCE, "plugins.json"), "utf8"));
const canonical = config.canonical;
const skillNames = readdirSync(join(SOURCE, "skills"))
  .filter((n) => !n.startsWith(".") && statSync(join(SOURCE, "skills", n)).isDirectory())
  .sort((a, b) => b.length - a.length || a.localeCompare(b));

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TOOL_PREFIX = new RegExp(`plugin_${escapeRegExp(canonical)}_`, "g");
const SKILL_NAME = new RegExp(
  `(?<![A-Za-z0-9_-])${escapeRegExp(canonical)}:(${skillNames.map(escapeRegExp).join("|")})(?![A-Za-z0-9_-])`,
  "g",
);

/** The file as this plugin carries it: the plugin's own name in tool and skill names. */
function render(buffer, plugin) {
  if (plugin === canonical || buffer.includes(0)) return buffer;
  const text = buffer.toString("utf8");
  const out = text.replace(TOOL_PREFIX, `plugin_${plugin}_`).replace(SKILL_NAME, `${plugin}:$1`);
  return out === text ? buffer : Buffer.from(out, "utf8");
}

function notice(plugin, { hooks = true }) {
  return [
    `Generated folders in plugins/${plugin}/ - do not edit them here.`,
    "",
    "  docs/     from knowledge/docs/ and knowledge/wiki/",
    "  skills/   from knowledge/skills/",
    ...(hooks
      ? ["  hooks/    from knowledge/hooks/"]
      : ["", "This plugin carries no hooks/ folder (knowledge/plugins.json): do not add one."]),
    "",
    "Edit the file under knowledge/, run `npm run sync`, and commit both. CI fails when",
    "these folders differ from what the sync writes. Everything else in this plugin",
    "(.claude-plugin/, .mcp.json, README.md, changelog.d/) is edited in place.",
    "",
  ].join("\n");
}

/** Every generated file of one plugin: path inside the plugin → { data, mode }. */
function expected(plugin, { excludeSkills = [], hooks = true }) {
  const files = new Map();
  for (const skill of excludeSkills) {
    if (!existsSync(join(SOURCE, "skills", skill))) {
      throw new Error(`knowledge/plugins.json: ${plugin} excludes skill "${skill}", which does not exist`);
    }
  }
  for (const [from, to] of MAPPING) {
    if (from === "hooks" && !hooks) continue;
    const base = join(SOURCE, from);
    for (const file of walk(base)) {
      const inside = posix(relative(base, file));
      if (from === "skills" && excludeSkills.includes(inside.split("/")[0])) continue;
      const target = `${to}/${inside}`;
      if (files.has(target)) {
        throw new Error(`${rel(file)} and another source file both map to ${target}`);
      }
      files.set(target, {
        data: render(readFileSync(file), plugin),
        mode: statSync(file).mode & 0o111 ? 0o755 : 0o644,
      });
    }
  }
  files.set(NOTICE, { data: Buffer.from(notice(plugin, { hooks }), "utf8"), mode: 0o644 });
  return files;
}

/** Generated files on disk right now, as paths inside the plugin. */
function present(pluginDir) {
  const out = [];
  for (const root of GENERATED_ROOTS) {
    for (const file of walk(join(pluginDir, root))) out.push(posix(relative(pluginDir, file)));
  }
  if (existsSync(join(pluginDir, NOTICE))) out.push(NOTICE);
  return out;
}

function removeEmptyDirs(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) removeEmptyDirs(p);
  }
  if (readdirSync(dir).filter((n) => !NOISE.test(n)).length === 0) {
    for (const name of readdirSync(dir)) rmSync(join(dir, name));
    rmdirSync(dir);
  }
}

const problems = [];
let written = 0;
let removed = 0;

for (const [plugin, options] of Object.entries(config.plugins)) {
  const pluginDir = join(PLUGINS_DIR, plugin);
  if (!existsSync(join(pluginDir, ".claude-plugin", "plugin.json"))) {
    problems.push(`plugins/${plugin}: listed in knowledge/plugins.json but has no .claude-plugin/plugin.json`);
    continue;
  }
  const want = expected(plugin, options);
  const have = new Set(present(pluginDir));

  for (const [path, { data, mode }] of want) {
    const target = join(pluginDir, path);
    const current = have.has(path) ? readFileSync(target) : null;
    const sameData = current !== null && current.equals(data);
    const sameMode = current !== null && (statSync(target).mode & 0o111 ? 0o755 : 0o644) === mode;
    if (sameData && sameMode) continue;
    if (CHECK) {
      problems.push(`${rel(target)}: ${current === null ? "missing" : sameData ? "file mode differs" : "differs from its source"}`);
      continue;
    }
    mkdirSync(dirname(target), { recursive: true });
    if (!sameData) writeFileSync(target, data);
    chmodSync(target, mode);
    written++;
  }

  for (const path of have) {
    if (want.has(path)) continue;
    const target = join(pluginDir, path);
    if (CHECK) {
      problems.push(`${rel(target)}: not in knowledge/ — a generated folder holds only what the sync writes`);
      continue;
    }
    rmSync(target);
    removed++;
  }
  if (!CHECK) for (const root of GENERATED_ROOTS) removeEmptyDirs(join(pluginDir, root));

  const without = [...(options.excludeSkills ?? []), ...(options.hooks === false ? ["hooks/"] : [])];
  console.log(`sync: plugins/${plugin} — ${want.size} generated files${without.length ? `, without ${without.join(", ")}` : ""}`);
}

if (problems.length) {
  for (const p of problems) console.error(`✘ ${p}`);
  console.error(
    CHECK
      ? `\n${problems.length} difference(s). Edit under knowledge/, run \`npm run sync\`, and commit the result.`
      : `\n${problems.length} problem(s).`,
  );
  process.exit(1);
}
console.log(CHECK ? "✔ generated folders match knowledge/" : `✔ wrote ${written} file(s), removed ${removed}`);
