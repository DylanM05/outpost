const files = import.meta.glob<string>(
  ["./fixtures/**/*", "!./fixtures/**/__pycache__/**", "!./fixtures/**/*.pyc"],
  { query: "?raw", import: "default", eager: true },
);

const projects = new Map<string, Record<string, string>>();
for (const [path, text] of Object.entries(files)) {
  const relative = path.slice("./fixtures/".length);
  const slash = relative.indexOf("/");
  if (slash < 1) continue;
  const project = relative.slice(0, slash);
  const file = relative.slice(slash + 1);
  const bundle = projects.get(project) ?? {};
  bundle[file] = text;
  projects.set(project, bundle);
}

export function projectNames(): string[] {
  return [...projects.keys()].sort();
}

export function projectFiles(name: string): Record<string, string> {
  const files = projects.get(name);
  if (!files) throw new Error(`Unknown project: ${name}`);
  return { ...files };
}
