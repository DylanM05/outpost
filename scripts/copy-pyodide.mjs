// Copies the Pyodide runtime into public/ so the game serves Python itself.
// No CDN is involved: a self-hosted install works fully offline.
import { cpSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "node_modules", "pyodide");
const target = join(root, "public", "pyodide");

if (!existsSync(source)) {
  console.warn("[copy-pyodide] pyodide is not installed yet; skipping.");
  process.exit(0);
}

const runtimeFile = /\.(mjs|js|wasm|zip|json)$/;
const skip = new Set(["package.json"]);

mkdirSync(target, { recursive: true });
let copied = 0;
for (const name of readdirSync(source)) {
  if (!runtimeFile.test(name) || skip.has(name)) continue;
  cpSync(join(source, name), join(target, name));
  copied++;
}
console.log(`[copy-pyodide] copied ${copied} runtime files to public/pyodide`);

// Use the exact wheel selected by the installed runtime. Only the build
// machine contacts the package mirror. Browsers load wheels from this app.
const { createHash } = await import("node:crypto");
const { readFileSync, writeFileSync } = await import("node:fs");
const { version } = JSON.parse(readFileSync(join(source, "package.json"), "utf8"));
const { packages } = JSON.parse(readFileSync(join(source, "pyodide-lock.json"), "utf8"));
const mirror = process.env.PYODIDE_MIRROR ?? "https://cdn.jsdelivr.net/pyodide/v" + version + "/full/";
const installed = new Set();
async function provision(name) {
  if (installed.has(name)) return;
  installed.add(name);
  const { depends, file_name, sha256 } = packages[name];
  for (const dependency of depends) await provision(dependency);
  const path = join(target, file_name);
  const valid = bytes => createHash("sha256").update(bytes).digest("hex") === sha256;
  if (existsSync(path) && valid(readFileSync(path))) return;
  const response = await fetch(new URL(file_name, mirror), { signal: AbortSignal.timeout(90000) });
  if (!response.ok) throw new Error(file_name + " download failed with HTTP " + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!valid(bytes)) throw new Error(file_name + " does not match the Pyodide lockfile");
  writeFileSync(path, bytes);
  console.log("[copy-pyodide] verified and installed " + file_name);
}
await provision("pygame-ce");
await provision("pandas");
await provision("pyarrow");
await provision("polars");
