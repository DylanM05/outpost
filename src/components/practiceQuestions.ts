// A one-question warm-up offered in the briefing after several failed
// submissions. The questions are hand-written and generic: they practise the
// skill a mission uses, never the mission itself, so they can't give away a
// solution. Answering one touches nothing in the save.

import type { Mission } from "../content/parse";
import type { SkillId } from "../content/skills";
import { isRestored, noHelpActive } from "../game/rules";
import type { SaveData } from "../game/save";

// Failed submissions before the warm-up is offered. Hints unlock at 2 and the
// easier-start offer at 3, so this comes after both.
export const PRACTICE_AFTER_FAILS = 4;

export interface PracticeOption {
  text: string;
  why: string;
}

export interface PracticeQuestion {
  skill: SkillId;
  prompt: string;
  code?: string;
  // Language the code is written in, for the reader and for screen readers.
  codeLabel: string;
  options: PracticeOption[];
  answer: number;
}

type Family = "python" | "sql" | "terminal";

type Entry = Omit<PracticeQuestion, "skill">;

const PYTHON: Partial<Record<SkillId, Entry>> = {
  variables: {
    prompt: "What does this print?",
    code: 'count = 3\ncount + 1\nprint(count)',
    codeLabel: "Python",
    options: [
      { text: "3", why: "`count + 1` works out 4 and throws it away. Only `count = count + 1` (or `count += 1`) stores it." },
      { text: "4", why: "`count + 1` calculates 4 but never stores it, so `count` is still 3. You need `count = count + 1`." },
      { text: "An error", why: "A bare expression like `count + 1` is allowed; Python just discards the result." },
    ],
    answer: 0,
  },
  types: {
    prompt: 'A program reads `amount = input()` and the user types `5`. What is `amount * 2`?',
    codeLabel: "Python",
    options: [
      { text: "10", why: "`input()` always returns text, so `amount` is the string \"5\", not the number 5." },
      { text: '"55"', why: "Multiplying a string repeats it. Convert first with `int(amount)` to do arithmetic." },
      { text: "An error", why: "`str * int` is allowed in Python and repeats the text. `str + int` is the one that errors." },
    ],
    answer: 1,
  },
  functions: {
    prompt: "What does this print?",
    code: "def double(n):\n    print(n * 2)\n\nresult = double(4)\nprint(result)",
    codeLabel: "Python",
    options: [
      { text: "8, then 8", why: "`print` shows a value but doesn't hand it back. The function has no `return`, so `result` is `None`." },
      { text: "8, then None", why: "`print` only displays. A function without `return` gives back `None`. Use `return n * 2` to pass the value out." },
      { text: "Just 8", why: "The second `print(result)` still runs; it prints `None` because nothing was returned." },
    ],
    answer: 1,
  },
  conditionals: {
    prompt: "What does this print when `temp` is 30?",
    code: 'if temp > 10:\n    print("warm")\nelif temp > 25:\n    print("hot")\nelse:\n    print("cold")',
    codeLabel: "Python",
    options: [
      { text: "warm", why: "Python checks branches top to bottom and stops at the first true one. Put the narrower test (`> 25`) first." },
      { text: "hot", why: "30 > 10 is already true, so the first branch runs and the `elif` is never checked." },
      { text: "warm, then hot", why: "In an if/elif/else chain only one branch runs. Separate `if` statements would both run." },
    ],
    answer: 0,
  },
  loops: {
    prompt: "What does this print?",
    code: "total = 0\nfor n in [2, 4, 6]:\n    total = n\nprint(total)",
    codeLabel: "Python",
    options: [
      { text: "12", why: "`total = n` replaces the total each pass. To add up, write `total = total + n` (or `total += n`)." },
      { text: "6", why: "Each pass overwrites `total`, so only the last item survives. Accumulating needs `total += n`." },
      { text: "0", why: "The loop does change `total`; it just replaces it instead of adding to it." },
    ],
    answer: 1,
  },
  lists: {
    prompt: "What does `items[3]` give when `items = [\"a\", \"b\", \"c\"]`?",
    codeLabel: "Python",
    options: [
      { text: '"c"', why: "Indexes start at 0, so `\"c\"` is `items[2]`. The last item is also `items[-1]`." },
      { text: "None", why: "Python doesn't return `None` for a missing index; it raises an error." },
      { text: "An IndexError", why: "A 3-item list has indexes 0, 1 and 2. Use `items[-1]` or `items[len(items) - 1]` for the last one." },
    ],
    answer: 2,
  },
  strings: {
    prompt: "What does this print?",
    code: 'name = "  Ada "\nname.strip()\nprint("[" + name + "]")',
    codeLabel: "Python",
    options: [
      { text: "[Ada]", why: "Strings can't be changed in place. `strip()` returns a new string, which this code throws away." },
      { text: "[  Ada ]", why: "String methods return new strings. Keep the result: `name = name.strip()`." },
      { text: "An error", why: "Calling `name.strip()` on its own is legal; the result is just discarded." },
    ],
    answer: 1,
  },
  dictionaries: {
    prompt: 'With `stock = {"bolts": 4}`, what does `stock["nuts"]` do?',
    codeLabel: "Python",
    options: [
      { text: "Gives 0", why: "Dictionaries have no default value. `stock.get(\"nuts\", 0)` gives 0 when the key is missing." },
      { text: "Gives None", why: "Square brackets don't fall back to `None`; `stock.get(\"nuts\")` does." },
      { text: "Raises a KeyError", why: "Use `stock.get(\"nuts\", 0)`, or check `\"nuts\" in stock` first." },
    ],
    answer: 2,
  },
  errors: {
    prompt: "What does this print?",
    code: 'try:\n    n = int("ten")\n    print("parsed")\nexcept ValueError:\n    print("bad number")\nprint("done")',
    codeLabel: "Python",
    options: [
      { text: "parsed, then done", why: "`int(\"ten\")` fails, so the rest of the `try` block is skipped." },
      { text: "bad number, then done", why: "The error jumps straight to the matching `except`, then the program carries on after the block." },
      { text: "bad number", why: "Once the `except` block handles the error, the code after the try statement still runs." },
    ],
    answer: 1,
  },
  // Python missions that talk to SQLite.
  sql: {
    prompt: "Which is the safe way to look up a name the user typed?",
    codeLabel: "Python",
    options: [
      { text: 'db.execute(f"SELECT * FROM crew WHERE name = \'{name}\'")', why: "Pasting input into the SQL text lets a crafted name rewrite the query (SQL injection), and a stray `'` breaks it." },
      { text: 'db.execute("SELECT * FROM crew WHERE name = ?", (name,))', why: "The `?` placeholder sends the value separately, so it can never change the query. Note the tuple: `(name,)`." },
      { text: 'db.execute("SELECT * FROM crew WHERE name = ?", name)', why: "Close, but the values must be a sequence. A bare string is treated as one value per character." },
    ],
    answer: 1,
  },
};

const SQL: Partial<Record<SkillId, Entry>> = {
  "sql-queries": {
    prompt: "Which query finds rows where `status` has no value?",
    codeLabel: "SQL",
    options: [
      { text: "WHERE status = NULL", why: "Comparing anything to NULL with `=` is never true, so this returns no rows." },
      { text: "WHERE status IS NULL", why: "NULL means unknown, so SQL needs `IS NULL` / `IS NOT NULL` to test for it." },
      { text: "WHERE status = ''", why: "An empty string is a value. NULL is the absence of one." },
    ],
    answer: 1,
  },
  "sql-aggregations": {
    prompt: "You want the number of orders per customer. What is wrong with this query?",
    code: "SELECT customer_id, COUNT(*)\nFROM orders;",
    codeLabel: "SQL",
    options: [
      { text: "COUNT(*) can't be used with other columns", why: "It can, once the query says how to group the rows." },
      { text: "It needs GROUP BY customer_id", why: "Without GROUP BY, COUNT collapses every row into one. Group by the column you want one row per." },
      { text: "It needs WHERE customer_id IS NOT NULL", why: "Filtering doesn't split the count per customer; grouping does." },
    ],
    answer: 1,
  },
  "sql-joins": {
    prompt: "Every customer must appear, even ones with no orders. Which join keeps them?",
    code: "SELECT c.name, o.id\nFROM customers c\n____ orders o ON o.customer_id = c.id;",
    codeLabel: "SQL",
    options: [
      { text: "JOIN", why: "An inner JOIN drops customers who have no matching order." },
      { text: "LEFT JOIN", why: "LEFT JOIN keeps every row from the left table and fills missing order columns with NULL." },
      { text: "CROSS JOIN", why: "CROSS JOIN pairs every customer with every order, ignoring the ON condition." },
    ],
    answer: 1,
  },
  "sql-schema-dml": {
    prompt: "What does this statement do?",
    code: "UPDATE parts SET price = 0;",
    codeLabel: "SQL",
    options: [
      { text: "Nothing, because it has no WHERE", why: "WHERE is optional, and leaving it out is the dangerous case." },
      { text: "Sets price to 0 on every row", why: "Without WHERE, UPDATE and DELETE touch every row. Add `WHERE id = ?` to target one." },
      { text: "Sets price to 0 on the first row", why: "SQL has no idea of a 'first row' here; it changes them all." },
    ],
    answer: 1,
  },
};

const TERMINAL: Partial<Record<SkillId, Entry>> = {
  shell: {
    prompt: "You run `echo $name` and it prints a blank line. What's the likeliest cause?",
    codeLabel: "Shell",
    options: [
      { text: "echo can't print variables", why: "echo prints whatever the shell expands `$name` to." },
      { text: "name was set with spaces: name = ada", why: "In the shell, `name = ada` runs a command called `name`. Write `name=ada` with no spaces." },
      { text: "Variables need quotes: echo '$name'", why: "Single quotes stop expansion and print `$name` literally. Double quotes are fine." },
    ],
    answer: 1,
  },
  filesystem: {
    prompt: "You're in `/home/ada/logs`. Where does `cd ../notes` take you?",
    codeLabel: "Shell",
    options: [
      { text: "/home/ada/logs/notes", why: "`..` means the parent folder, so you go up before going into `notes`." },
      { text: "/home/ada/notes", why: "`..` is the parent (`/home/ada`), then `notes` inside it. Run `pwd` to check where you are." },
      { text: "/notes", why: "Only a path starting with `/` begins at the root. `../notes` is relative to where you are." },
    ],
    answer: 1,
  },
  "reading-files": {
    prompt: "Which command shows only the lines of `app.log` that contain `ERROR`?",
    codeLabel: "Shell",
    options: [
      { text: "find ERROR app.log", why: "`find` looks for files by name and type, not for text inside them." },
      { text: "grep ERROR app.log", why: "grep prints matching lines. Add `-i` to ignore case or `-n` for line numbers." },
      { text: "cat app.log ERROR", why: "cat treats `ERROR` as another file to print, not a search term." },
    ],
    answer: 1,
  },
  streams: {
    prompt: "What does `ls missing.txt > out.txt` leave in out.txt when the file doesn't exist?",
    codeLabel: "Shell",
    options: [
      { text: "The error message", why: "`>` only redirects standard output. Errors go to standard error, which still reaches the screen." },
      { text: "Nothing: it's empty", why: "Use `2>` for errors, or `> out.txt 2>&1` to send both to the file." },
      { text: "The command fails before creating it", why: "The shell creates (or empties) out.txt before ls even runs." },
    ],
    answer: 1,
  },
  commits: {
    prompt: "You edited `notes.txt` and ran `git commit -m \"Update notes\"`. Git says there's nothing to commit. Why?",
    codeLabel: "Git",
    options: [
      { text: "The message needs to be longer", why: "Git accepts any non-empty message." },
      { text: "The change isn't staged yet", why: "Commits take what's staged. Run `git add notes.txt` first, and `git status` shows what's staged." },
      { text: "You must push before committing", why: "Commits are local. Pushing comes after." },
    ],
    answer: 1,
  },
  branches: {
    prompt: "You create a branch with `git branch fix`, then commit. Which branch gets the commit?",
    codeLabel: "Git",
    options: [
      { text: "fix", why: "`git branch fix` creates the branch but leaves you where you were. Switch with `git switch fix`." },
      { text: "The branch you were already on", why: "Creating a branch doesn't switch to it. `git switch -c fix` creates and switches in one step." },
      { text: "Both branches", why: "A commit only moves the branch you're currently on." },
    ],
    answer: 1,
  },
  undoing: {
    prompt: "You staged `config.yml` by mistake but want to keep your edits. Which command unstages it?",
    codeLabel: "Git",
    options: [
      { text: "git restore --staged config.yml", why: "`--staged` takes it out of the staging area and leaves the file in your folder untouched." },
      { text: "git restore config.yml", why: "Without `--staged`, restore throws away your unstaged edits in the file." },
      { text: "git reset --hard", why: "`--hard` discards every uncommitted change in the repository." },
    ],
    answer: 0,
  },
  remotes: {
    prompt: "`git push` is rejected because the remote has commits you don't. What do you do first?",
    codeLabel: "Git",
    options: [
      { text: "git push --force", why: "Forcing overwrites the remote and throws away other people's commits." },
      { text: "git pull, then push", why: "Bring in the remote commits (fetch and merge or rebase), resolve anything, then push." },
      { text: "Delete the remote branch", why: "That throws away everyone's work on it." },
    ],
    answer: 1,
  },
};

const BANKS: Record<Family, Partial<Record<SkillId, Entry>>> = { python: PYTHON, sql: SQL, terminal: TERMINAL };

function familyOf(mission: Mission): Family | null {
  if (mission.kind === "terminal") return "terminal";
  if (mission.language === "python") return "python";
  if (mission.language === "sql") return "sql";
  return null;
}

// The question for a mission's first skill that has one in its language.
export function questionFor(mission: Mission): PracticeQuestion | null {
  const family = familyOf(mission);
  if (!family) return null;
  const bank = BANKS[family];
  for (const skill of mission.skills) {
    const entry = bank[skill];
    if (entry) return { skill, ...entry };
  }
  return null;
}

// Offered once the player has failed this attempt enough times, while help is
// allowed and the mission is still unfinished. Maintenance calls never get it.
export function practiceFor(mission: Mission, save: SaveData): PracticeQuestion | null {
  if (mission.reviewSkill || noHelpActive(mission, save) || isRestored(save, mission.id)) return null;
  if ((save.submits[mission.id] ?? 0) < PRACTICE_AFTER_FAILS) return null;
  return questionFor(mission);
}

export function practiceBanks(): Record<Family, Partial<Record<SkillId, Entry>>> {
  return BANKS;
}

export function feedbackFor(question: PracticeQuestion, choice: number): { correct: boolean; why: string } {
  return { correct: choice === question.answer, why: question.options[choice].why };
}
