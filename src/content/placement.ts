import type { TrackId } from "./regions";
import type { SupportLevel } from "./parse";

interface Prompt {
  code: string;
  answer: string;
  why: string;
}

export const placement: Record<TrackId, [Prompt, Prompt, Prompt]> = {
  // Agentic work builds on Python and tests, so it checks those.
  agents: [
    { code: "def limit(level):\n    return min(level, 80)\n\nprint(limit(95))", answer: "80", why: "min returns the smaller value, so 95 is held at 80." },
    { code: "def longest(names):\n    return max(names, key=len)\n\ntry:\n    print(longest([]))\nexcept ValueError:\n    print('no names')", answer: "no names", why: "max raises ValueError for an empty list. The handler prints the message." },
    { code: "def dedupe(items):\n    return list(dict.fromkeys(items))\n\nassert dedupe([2, 2]) == [2]\nprint(dedupe([3, 1, 3]) == [1, 3])", answer: "False", why: "The assertion passes. dict.fromkeys keeps the first-seen order, so the result is [3, 1]." },
  ],
  c: [
    { code: '#include <stdio.h>\nint main(void) {\n    int pairs = 9 / 2;\n    printf("%d\\n", pairs);\n    return 0;\n}', answer: "4", why: "Integer division discards the fractional part of 4.5." },
    { code: '#include <stdio.h>\nint main(void) {\n    int cells[] = {1, 4, 7};\n    int *p = &cells[1];\n    *p += 3;\n    printf("%d\\n", cells[1]);\n    return 0;\n}', answer: "7", why: "p points at the second cell. Adding 3 through the pointer changes 4 to 7." },
    { code: '#include <stdio.h>\nint main(void) {\n    char tag[] = "ABC";\n    printf("%zu\\n", sizeof tag);\n    return 0;\n}', answer: "4", why: "The three characters and the terminating zero byte occupy four bytes in the array." },
  ],
  go: [
    { code: 'package main\nimport "fmt"\nfunc main() {\n    load := 7\n    load += 4\n    fmt.Println(load)\n}', answer: "11", why: "The short declaration sets load to 7. Adding 4 leaves 11." },
    { code: 'package main\nimport "fmt"\nfunc main() {\n    a := []int{2, 5, 9}\n    b := a[1:]\n    b[0]++\n    fmt.Println(a[1])\n}', answer: "6", why: "The two slices share storage. The first element of b is the second element of a." },
    { code: 'package main\nimport "fmt"\nfunc add(n int) { n++ }\nfunc main() {\n    n := 8\n    add(n)\n    fmt.Println(n)\n}', answer: "8", why: "The parameter is a copy, so incrementing it leaves the original at 8." },
  ],
  python: [
    { code: "fuel = 8\nfuel -= 3\nprint(fuel)", answer: "5", why: "Subtracting 3 from 8 leaves 5." },
    { code: "cells = [2, 4, 8]\nprint(cells[-2])", answer: "4", why: "A negative index counts from the end. The second cell from the end holds 4." },
    { code: "def usable(values):\n    return sum(x for x in values if x > 2)\n\nprint(usable([2, 5, 1, 3]))", answer: "8", why: "Only 5 and 3 pass the strict comparison. Their sum is 8." },
  ],
  javascript: [
    { code: "const volts = 0;\nconsole.log(volts ?? 12);", answer: "0", why: "The fallback only applies to null or undefined. Zero is a reading." },
    { code: "const ids = [1, 2, 3];\nconst next = ids.map(n => n * 2);\nconsole.log(ids[1] + next[1]);", answer: "6", why: "map creates a new array. The original 2 and the doubled 4 add up to 6." },
    { code: "let n = 2;\nPromise.resolve().then(() => console.log(n));\nn *= 3;", answer: "6", why: "The synchronous multiplication runs before the promise callback reads n." },
  ],
  typescript: [
    { code: "const cell: [string, number] = ['A', 4];\nconsole.log(cell[1]);", answer: "4", why: "The tuple stores a number in its second position, at index 1." },
    { code: "function size(x: string | number) {\n  return typeof x === 'string' ? x.length : x;\n}\nconsole.log(size('1024'));", answer: "4", why: "The string branch returns the number of characters in 1024." },
    { code: "function take<T>(xs: T[]): T | undefined {\n  return xs.pop();\n}\nconst a = [4, 7, 9];\nconsole.log((take(a) ?? 0) + a.length);", answer: "11", why: "pop returns 9 and shortens the array to two items before the length is read." },
  ],
  sql: [
    { code: "SELECT 3 * 4 + 1;", answer: "13", why: "SQLite multiplies first, then adds 1." },
    { code: "WITH log(v) AS (VALUES (2), (NULL), (2))\nSELECT COUNT(v) FROM log;", answer: "2", why: "COUNT(v) skips NULL and counts both copies of 2." },
    { code: "WITH log(v) AS (VALUES (1), (3), (3), (4))\nSELECT SUM(DISTINCT v) FROM log WHERE v > 1;", answer: "7", why: "The filter removes 1. DISTINCT leaves one 3 and one 4." },
  ],
};

export function suggestedSupport(track: TrackId, answers: string[]): SupportLevel {
  const score = placement[track].filter(({ answer }, i) => answers[i]?.trim() === answer).length;
  return score === 3 ? "challenge" : score === 2 ? "standard" : "guided";
}
