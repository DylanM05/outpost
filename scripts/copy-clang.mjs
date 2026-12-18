// Clang is served by the app and fetched only when the C path opens.
import { cpSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = join(root, "node_modules/@live-codes/clang-wasm");
const target = join(root, "public/clang");
mkdirSync(target, { recursive: true });
for (const entry of ["bin", "runtime-manifest.v1.json"]) {
  cpSync(join(source, "assets", entry), join(target, entry), { recursive: true });
}
for (const entry of ["LICENSE", "THIRD-PARTY-NOTICES.md"]) {
  cpSync(join(source, entry), join(target, entry));
}
for (const entry of ["LICENSE.emscripten.txt", "LICENSE.llvm.txt"]) {
  cpSync(join(root, "node_modules/@wasm-idle/llvm-core", entry), join(target, entry));
}
