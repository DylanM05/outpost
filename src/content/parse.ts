// Missions are authored as Markdown files; see docs/AUTHORING.md for the format.
import { parseExplain, type Explain } from "./explain";
import { isSkillId, type SkillId } from "./skills";

export const SUPPORT_LEVELS = ["guided", "standard", "challenge"] as const;
export type SupportLevel = (typeof SUPPORT_LEVELS)[number];

export const LANGUAGES = ["python", "javascript", "sql", "typescript", "go", "c"] as const;
export type Language = (typeof LANGUAGES)[number];

// code: write a program that passes tests. predict: read a program and type
// exactly what it prints, without running it. terminal: work in the relay
// terminal, a real Linux shell, until the machine is in the right state.
const KINDS = ["code", "predict", "terminal"] as const;
export type MissionKind = (typeof KINDS)[number];

const SCENES = ["console", "tests", "drone", "work", "sort", "calls", "grid", "plot", "arcade", "shore", "files", "repo"] as const;
export type Scene = (typeof SCENES)[number];

const SYMBOLS = ["equipment", "instrument", "controller"] as const;
export type SchematicSymbol = (typeof SYMBOLS)[number];

export interface Fault {
  from: number;
  to: number;
  note: string;
}

export interface Inspection {
  stated: boolean;
  faults: Fault[];
}

function parseFaults(text: string, starter: string, fail: (message: string) => never): Fault[] {
  if (text.trim() === "none") return [];
  const length = starter.replace(/\n$/, "").split("\n").length;
  const faults: Fault[] = [];
  for (const line of text.trim().split("\n")) {
    const match = line.trim().match(/^(\d+)(?:-(\d+))?:\s*(.+)$/) ?? fail(`fault line "${line}" needs a note`);
    const from = Number(match[1]), to = Number(match[2] ?? match[1]);
    if (from < 1) fail("fault lines start at 1");
    if (to < from) fail(`fault range ${from}-${to} runs backwards`);
    if (to > length) fail(`fault line ${to} is past the end of the starter`);
    if (faults.some(f => from <= f.to && to >= f.from)) fail("faults overlap");
    faults.push({ from, to, note: match[3] });
  }
  return faults;
}

export interface Mission {
  id: string;
  // The region folder the mission was loaded from; empty for maintenance calls.
  region: string;
  kind: MissionKind;
  language: Language;
  title: string;
  system: string;
  symbol: SchematicSymbol;
  scene: Scene;
  skills: SkillId[];
  assessment: boolean;
  reviewSkill?: SkillId;
  prerequisite?: string;
  briefing: string;
  objective: string;
  concept: string;
  hints: string[];
  restored: string;
  explain?: Explain;
  // code missions
  inspection: Inspection | null;
  // The "## Provided" helpers every starter and the solution begin with,
  // including the blank lines before the player's task; empty for none.
  provided?: string;
  starters: Record<SupportLevel, string>;
  checks: string;
  hiddenChecks: string;
  subject: string;
  solution: string;
  // predict missions: the program to read, and what the author says it prints
  // (the content tests confirm the two agree)
  program: string;
  expectedOutput: string;
  // Submitted project snapshots are separate from editable mission workspaces.
  projectCheckpoint?: boolean;
  workspaceFrom?: string;
  // terminal missions: bash scripts that build the scene before the player
  // starts, one run as root and then one as the player; the commands that
  // solve it are the solution. A report is a question the player answers
  // from what they find.
  rootSetup: string;
  setup: string;
  report: Report | null;
  // The Git repository the repo scene shows while the terminal isn't inside
  // one, such as "~/tools"; empty for none.
  repo: string;
  // terminal missions may seed a bundled project fixture
  project: string;
}

export interface Report {
  question: string;
  answer: string;
}

// A system is a lamp on the schematic. Its missions are consecutive files.
export interface System {
  name: string;
  region: string;
  symbol: SchematicSymbol;
  missions: Mission[];
}

function oneOf<T extends string>(options: readonly T[], value: string): value is T {
  return (options as readonly string[]).includes(value);
}

// A Guided diff replaces one contiguous group of whole lines. Ambiguous or
// stale edits must fail at load time instead of handing out a solved starter.
function guidedRepair(solution: string, diff: string, fail: (message: string) => never): string {
  const lines = diff.replace(/\n$/, "").split("\n");
  const split = lines.findIndex(line => line.startsWith("+"));
  if (split < 1 || !lines.slice(0, split).every(line => line.startsWith("-")) ||
      !lines.slice(split).every(line => line.startsWith("+"))) {
    fail("Guided diff needs removed lines (-) followed by replacement lines (+)");
  }
  // Include both line boundaries so a short edit cannot match part of a line.
  const block = (part: string[]) => "\n" + part.map(line => line.slice(1)).join("\n") + "\n";
  const before = block(lines.slice(0, split));
  const after = block(lines.slice(split));
  const source = "\n" + solution;
  const start = source.indexOf(before);
  if (start < 0 || start !== source.lastIndexOf(before) || before === after) {
    fail("Guided diff must change one unique block of the solution");
  }
  return (source.slice(0, start) + after + source.slice(start + before.length)).slice(1);
}

// The text a "## Provided" block puts before every starter. The editor finds
// the player's task by looking for exactly this prefix.
export function providedPrefix(provided: string | null): string {
  return provided ? provided + "\n\n" : "";
}

export function parseMission(source: string, file: string, region = ""): Mission {
  const fail = (message: string): never => {
    throw new Error(`${file}: ${message}`);
  };

  const text = source.replace(/\r\n/g, "\n");
  const front = text.match(/^---\n([\s\S]*?)\n---\n/) ?? fail("missing front matter between --- lines");
  const meta = new Map<string, string>();
  for (const line of front[1].split("\n")) {
    if (!line.trim()) continue;
    const pair = line.match(/^(\w+):\s*(.*)$/) ?? fail(`can't read front matter line "${line}"`);
    meta.set(pair[1], pair[2].trim());
  }
  const field = (key: string) => meta.get(key) ?? fail(`front matter needs "${key}"`);

  // Sections start at "## Heading". Headings can't appear inside code blocks.
  const sections = new Map<string, string>();
  for (const part of text.slice(front[0].length).split(/^## /m).slice(1)) {
    const end = part.indexOf("\n");
    const name = (end === -1 ? part : part.slice(0, end)).trim().toLowerCase();
    sections.set(name, end === -1 ? "" : part.slice(end + 1).trim());
  }
  const prose = (name: string) => sections.get(name) ?? fail(`missing "## ${name}" section`);
  const code = (name: string) => {
    const block = prose(name).match(/^```[\w-]*\n([\s\S]*?)^```/m) ?? fail(`"## ${name}" needs a fenced code block`);
    return block[1];
  };
  const optionalCode = (name: string) => (sections.has(name) ? code(name) : null);

  const kind = meta.get("kind") ?? "code";
  if (!oneOf(KINDS, kind)) fail(`kind must be one of ${KINDS.join(", ")}`);

  const language = meta.get("language") ?? "python";
  if (!oneOf(LANGUAGES, language)) fail(`language must be one of ${LANGUAGES.join(", ")}`);

  const skills = field("skills").split(",").map((s) => s.trim());
  for (const skill of skills) if (!isSkillId(skill)) fail(`unknown skill "${skill}"`);

  const scene = field("scene");
  if (!oneOf(SCENES, scene)) fail(`scene must be one of ${SCENES.join(", ")}`);
  const symbol = field("symbol");
  if (!oneOf(SYMBOLS, symbol)) fail(`symbol must be one of ${SYMBOLS.join(", ")}`);

  const hints = [...prose("hints").matchAll(/^\d+\.\s+(.+)$/gm)].map((m) => m[1].trim());
  if (hints.length === 0) fail(`"## hints" needs a numbered list`);

  const reviewSkill = meta.get("reviewSkill");
  if (reviewSkill && !isSkillId(reviewSkill)) fail(`unknown review skill "${reviewSkill}"`);
  if (reviewSkill && !skills.includes(reviewSkill)) fail("review skill must appear in skills");
  if (reviewSkill && !meta.get("prerequisite")) fail("review needs a prerequisite mission id");

  const inspect = meta.get("inspect");
  if (sections.has("provided") && (kind !== "code" || inspect !== undefined)) {
    fail('only non-inspection code missions can use "## Provided"');
  }
  if (inspect === undefined && sections.has("faults")) fail('"## faults" needs inspect:');
  if (inspect !== undefined && kind !== "code") fail("only code missions can use inspect:");
  if (sections.has("explain") && meta.get("assessment") !== "true") fail("Explain requires assessment: true");

  const common = {
    inspection: null,
    id: field("id"),
    region,
    kind: kind as MissionKind,
    language: language as Language,
    title: field("title"),
    system: field("system"),
    symbol: symbol as SchematicSymbol,
    scene: scene as Scene,
    skills: skills as SkillId[],
    assessment: meta.get("assessment") === "true",
    reviewSkill: reviewSkill as SkillId | undefined,
    prerequisite: meta.get("prerequisite"),
    briefing: prose("briefing"),
    objective: prose("objective"),
    concept: prose("concept"),
    hints,
    restored: prose("restored"),
    explain: sections.has("explain") ? parseExplain(prose("explain"), fail) : undefined,
  };

  const project = meta.get("project") ?? "";
  if (meta.has("project") && kind !== "terminal") fail('"project" is only for terminal missions');
  const noTerminal = { rootSetup: "", setup: "", report: null, repo: "", project: "" };

  if (kind === "predict") {
    return {
      ...common,
      ...noTerminal,
      setup: optionalCode("setup") ?? "",
      starters: { guided: "", standard: "", challenge: "" },
      checks: "",
      hiddenChecks: "",
      subject: "",
      solution: "",
      program: code("program"),
      expectedOutput: code("output"),
    };
  }

  if (kind === "terminal") {
    const report = sections.get("report");
    const question = report?.split(/^```/m)[0].trim();
    if (report !== undefined && !question) fail(`"## report" needs a question before its code block`);
    return {
      ...common,
      starters: { guided: "", standard: "", challenge: "" },
      checks: code("checks"),
      hiddenChecks: optionalCode("hidden checks") ?? "",
      subject: "",
      solution: code("solution"),
      program: "",
      expectedOutput: "",
      rootSetup: optionalCode("root setup") ?? "",
      setup: optionalCode("setup") ?? "",
      report: report === undefined ? null : { question: question!, answer: code("report").trim() },
      repo: meta.get("repo") ?? "",
      project,
    };
  }

  // Shared helpers stay editable, including during a Challenge replay.
  const prefix = providedPrefix(optionalCode("provided"));
  const solution = code("solution");
  const shared = optionalCode("starter");
  let inspection: Inspection | null = null;
  if (inspect !== undefined) {
    if (inspect !== "stated" && inspect !== "unstated") fail("inspect must be stated or unstated");
    if (shared === null || SUPPORT_LEVELS.some(level => sections.has("starter: " + level))) {
      return fail('inspection missions use a single "## Starter"');
    }
    if (!prose("faults").startsWith("```text\n")) fail('"## faults" needs a fenced text block');
    const faults = parseFaults(code("faults"), shared, fail);
    if (!faults.length && inspect === "stated") fail("a fault-free change must be unstated");
    inspection = { stated: inspect === "stated", faults };
  }
  const sourceCode = optionalCode("starter: guided") ?? shared ?? fail(`needs "## Starter" or "## Starter: guided"`);
  const guided = sections.get("starter: guided")?.startsWith("```diff\n")
    ? guidedRepair(solution, sourceCode, fail)
    : sourceCode;
  return {
    ...common,
    inspection,
    provided: prefix,
    starters: {
      guided: prefix + guided,
      standard: prefix + (optionalCode("starter: standard") ?? shared ?? guided),
      challenge: prefix + (optionalCode("starter: challenge") ?? shared ?? ""),
    },
    checks: code("checks"),
    hiddenChecks: optionalCode("hidden checks") ?? "",
    subject: optionalCode("subject") ?? "",
    solution: prefix + solution,
    program: "",
    expectedOutput: "",
    ...noTerminal,
    setup: optionalCode("setup") ?? "",
  };
}

export function groupSystems(missions: Mission[]): System[] {
  const systems: System[] = [];
  for (const mission of missions) {
    const last = systems.at(-1);
    if (last?.name === mission.system) {
      if (last.symbol !== mission.symbol) {
        throw new Error(`${mission.id}: symbol "${mission.symbol}" differs from the rest of ${mission.system}`);
      }
      last.missions.push(mission);
    } else if (systems.some((s) => s.name === mission.system)) {
      throw new Error(`${mission.id}: missions for ${mission.system} must be next to each other`);
    } else {
      systems.push({ name: mission.system, region: mission.region, symbol: mission.symbol, missions: [mission] });
    }
  }
  return systems;
}
