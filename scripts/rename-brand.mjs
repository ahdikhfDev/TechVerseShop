import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const ignored = new Set([".git", ".next", "coverage", "node_modules", ".pgdata", "storage"]);
const textExtensions = new Set([
  ".cjs", ".css", ".html", ".js", ".json", ".jsx", ".md", ".mjs", ".prisma",
  ".sql", ".svg", ".toml", ".ts", ".tsx", ".txt", ".xml", ".yml", ".yaml",
]);
const replacements = [
  [/TechVerse/g, "TechDwiKuntoro"],
  [/TECHVERSE/g, "TECHDWIKUNTORO"],
  [/techverse/g, "techdwikuntoro"],
];
let changed = 0;

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name)) await walk(path.join(directory, entry.name));
      continue;
    }
    if (!entry.isFile() || !textExtensions.has(path.extname(entry.name).toLowerCase())) continue;

    const file = path.join(directory, entry.name);
    const original = await readFile(file);
    if (original.includes(0)) continue;
    let content = original.toString("utf8");
    for (const [pattern, replacement] of replacements) content = content.replace(pattern, replacement);
    if (content !== original.toString("utf8")) {
      await writeFile(file, content, "utf8");
      changed += 1;
      console.log(path.relative(root, file));
    }
  }
}

await walk(root);
console.log(`Brand rename complete: updated ${changed} text files.`);
